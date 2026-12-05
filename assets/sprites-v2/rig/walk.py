import sys; sys.path.insert(0,'_rig'); sys.path.insert(0,'_tools')
from rig import *
from arms import arm_masks
CFG={'yuki':dict(base='yuki-walk1'),'kuro':dict(base='kuro-walk5b')}
G=1085; CW,CH=864,1152

def setup(who):
    name=CFG[who]['base']
    a,keep,cut=extract_legs(who,name); far,near=split_legs(keep)
    Lf=Leg(a,far,who); Ln=Leg(a,near,who)
    body=build_body(a,keep)
    arms={}
    for wh in ['near','far']:
        b,e,P=arm_masks(a,keep,who,wh)
        pm=a.astype(np.float32).copy(); pm[...,:3]*=pm[...,3:4]/255.; 
        piece=pm.copy(); piece[~e]=0
        er=ndi.binary_dilation(b,iterations=2)
        body[er]=0
        arms[wh]=dict(piece=piece,P=P)
    xs=np.where(~np.isnan(np.interp(np.arange(CW),np.arange(CW),cut)))[0]
    ymin=np.where(a[...,3]>128)[0].min()
    return dict(who=who,ymin=ymin,a=a,body=body,Lf=Lf,Ln=Ln,cut=cut,keep=keep,arms=arms)

def pose_frame(S,t,P):
    Lf,Ln=S['Lf'],S['Ln']
    Lleg=min(Lf.L1+Lf.L2,Ln.L1+Ln.L2)
    yb0=(Lf.sole(0)+Ln.sole(0))/2
    R=P['R']; Lift=P['lift']*Lleg
    hbob=P['hlo']+(P['hhi']-P['hlo'])*(1-math.cos(4*math.pi*t))/2
    h=yb0+Lleg*hbob
    Pv=S['Pv']
    hipy=G-h
    hips={'far':np.array([Pv[0]-P['hipsep'],hipy]),'near':np.array([Pv[0]+P['hipsep'],hipy])}
    layers={}
    info={}
    for nm,L,off in [('far',Lf,0.5),('near',Ln,0.0)]:
        p=(t+off)%1.0
        ps=0.6
        psi=math.radians(keyframe_interp(p,PSI))
        cdx=L.contact_dx(psi)
        if p<ps:
            xc=R/2-(p/ps)*R; x=xc-cdx; lift=0
        else:
            s_=(p-ps)/(1-ps)
            psi_end=math.radians(keyframe_interp(ps,PSI)); psi_st=math.radians(keyframe_interp(0.0,PSI))
            xa=-R/2-L.contact_dx(psi_end); xb=R/2-L.contact_dx(psi_st)
            e=0.5-0.5*math.cos(math.pi*s_)
            x=xa+(xb-xa)*e; lift=Lift*math.sin(math.pi*s_**0.85)
        ay=G-L.sole(psi)-lift
        Hd=hips[nm]; T=np.array([Hd[0]+x,ay])
        th1,th2=solve_pose(Hd,T,L.L1,L.L2)
        lay,cv_=L.render(Hd,th1,th2,psi,(CH,CW))
        layers[nm]=lay; info[nm]=dict(p=p,ankle=cv_.end.copy(),psi=psi,x=x,lift=lift,th1=th1,th2=th2,sole_y=cv_.end[1]+L.sole(psi),K=None)
    return layers,info,h,hips

def secondary(S,t,P):
    who=S['who']; a=S['a']
    H_,W_=CH,CW
    yy,xx=np.mgrid[0:H_,0:W_].astype(np.float32)
    Pv=S['Pv']
    ymin=S['ymin']; H0=1012.
    ycen=ymin+0.20*H0
    ybot=ymin+(0.62 if who=='kuro' else 0.46)*H0
    wy=np.clip((yy-ycen)/(ybot-ycen),0,1)**1.4*(yy<ybot+40)
    wl=smooth((Pv[0]-30-xx)/70)+0.5*smooth((xx-(Pv[0]+95))/45)
    wl=np.clip(wl,0,1)
    w_hair=wy*wl
    ph=2*math.pi*t
    dx=P['hair_dx']*np.sin(ph-1.0)*w_hair
    dy=P['hair_dy']*np.sin(2*ph-1.1)*w_hair
    # skirt sway
    waist=Pv[1]+10; hem=np.nanmean(S['cut'])
    w_sk=np.clip((yy-waist)/(hem-waist),0,1)*(yy<hem+6)
    dx+=P['skirt_dx']*np.sin(ph-0.8)*w_sk
    dy+=0*dx
    if who=='kuro':
        w_t=np.clip((Pv[0]-130-xx)/110,0,1)*(yy>ymin+0.70*H0)*(yy<ymin+0.9*H0)
        dy+=P['tail_dy']*np.sin(2*ph-1.5)*w_t
        dx+=P['tail_dx']*np.sin(ph-1.3)*w_t
    # ears: small lag sway for rows above head center
    w_e=np.clip((ycen-yy)/(ycen-ymin),0,1)**1.2
    dx+=P['ear_dx']*np.sin(2*ph-1.4)*w_e
    return dx,dy,yy,xx

def compose(S,t,P):
    layers,info,h,hips=pose_frame(S,t,P)
    body=S['body']; Pv=S['Pv']
    rho=math.radians(P['lean']+P['leanosc']*math.cos(4*math.pi*t+math.pi))
    M,R=affine_rot(Pv,rho,P.get('sway',0)*math.sin(2*math.pi*t),(G-h)-Pv[1])
    dxm,dym,yy,xx=secondary(S,t,P)
    body_w=cv2.remap(body,(xx-dxm).astype(np.float32),(yy-dym).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    bw=cv2.warpAffine(body_w,M,(CW,CH),flags=cv2.INTER_LINEAR,borderValue=0)
    out=np.zeros((CH,CW,4),np.float32)
    def arm_layer(wh,delta):
        P=S['arms'][wh]['P']
        Ra=np.array([[math.cos(delta),-math.sin(delta)],[math.sin(delta),math.cos(delta)]])
        A3=np.eye(3); A3[:2,:2]=Ra; A3[:2,2]=P-Ra@P
        B3=np.eye(3); B3[:2]=M
        T=(B3@A3)[:2]
        return cv2.warpAffine(S['arms'][wh]['piece'],T,(CW,CH),flags=cv2.INTER_LINEAR,borderValue=0)
    amp=math.radians(P['armamp'])
    dn=amp*(1+math.cos(2*math.pi*t))/2
    df=-amp*(1+math.cos(2*math.pi*t))/2
    out=over(out,arm_layer('far',df)); out=over(out,layers['far']); out=over(out,layers['near']); out=over(out,bw); out=over(out,arm_layer('near',dn))
    info['arm']=(math.degrees(dn),math.degrees(df))
    return out,info,h

def to_img(out):
    al=out[...,3:4]; rgb=np.where(al>1,out[...,:3]/np.maximum(al/255,1e-3),0)
    return Image.fromarray(np.dstack([rgb,al]).clip(0,255).astype(np.uint8),'RGBA')

PARAMS=dict(R=164,lift=0.30,hlo=0.915,hhi=0.99,hipsep=22,lean=3.0,leanosc=1.2,sway=3,hair_dx=8,hair_dy=6,skirt_dx=5,tail_dy=14,tail_dx=8,ear_dx=3,armamp=26)
if __name__=='__main__':
    who=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 12
    S=setup(who)
    cut=S['cut']; ok=~np.isnan(cut)
    S['Pv']=np.array([np.where(ok)[0].mean(), np.nanmean(cut)-50])
    print('Pv',S['Pv'])
    frames=[]
    for i in range(n):
        out,info,h=compose(S,i/n,PARAMS)
        im=to_img(out); frames.append(im)
        print(i,'near p=%.2f x=%.0f lift=%.0f | far p=%.2f x=%.0f lift=%.0f  soles %.0f %.0f'%(info['near']['p'],info['near']['x'],info['near']['lift'],info['far']['p'],info['far']['x'],info['far']['lift'],info['near']['sole_y'],info['far']['sole_y']))
    m=Image.new('RGBA',(432*6,576*((n+5)//6)),(130,130,130,255))
    for i,f in enumerate(frames):
        m.alpha_composite(f.resize((432,576),Image.LANCZOS),((i%6)*432,(i//6)*576))
    m.convert('RGB').save(f'/tmp/rig-{who}.png')
    import pickle
