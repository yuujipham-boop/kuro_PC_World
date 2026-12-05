import sys, json; sys.path.insert(0,'_rig'); sys.path.insert(0,'_tools')
from walk import *
S0=0.4743; FW,FH=360,512; AX,GY=180,496
N=12
def final_img(out,Pv):
    # crop region so that (Pv.x,G)->(180,496) at scale S0
    x0=Pv[0]-AX/S0; y0=G-GY/S0; w=FW/S0; h=FH/S0
    M=np.array([[1,0,-x0],[0,1,-y0]],np.float32)
    big=cv2.warpAffine(out,M,(int(round(w)),int(round(h))),flags=cv2.INTER_LINEAR,borderValue=0)
    sm=cv2.resize(big,(FW,FH),interpolation=cv2.INTER_AREA)
    return to_img(sm)

def layer_contact(lay):
    al=lay[...,3]>128; ys=np.where(al.any(1))[0]
    if len(ys)==0: return None
    b=ys.max(); band=al[max(b-5,0):b+1]; xs=np.where(band.any(0))[0]
    return b,xs.mean()

def run(who):
    S=setup(who); cut=S['cut']; ok=~np.isnan(cut)
    S['Pv']=np.array([np.where(ok)[0].mean(), np.nanmean(cut)-50])
    frames=[]; qa=[]
    import walk as W
    for i in range(N):
        t=i/N
        out,info,h=compose(S,t,PARAMS)
        layers,_,_,_=pose_frame(S,t,PARAMS)
        im=final_img(out,S['Pv']); frames.append(im)
        rec={'i':i,'t':round(t,3),'hip_h':round(h*S0,1)}
        for nm in ['near','far']:
            c=layer_contact(layers[nm])
            rec[nm]=dict(p=round(info[nm]['p'],3),bottom_y=round((c[0]-G)*S0+GY,1),foot_x=round((c[1]-S['Pv'][0])*S0,1),lift=round(info[nm]['lift']*S0,1),psi=round(math.degrees(info[nm]['psi']),1),ankle_x=round((info[nm]['ankle'][0]-S['Pv'][0])*S0,1))
        rec['arm']=[round(v,1) for v in info['arm']]
        qa.append(rec)
    for i,f in enumerate(frames): f.save(f'frames/{who}/{who}-walk-{i+1}.png')
    sheet=Image.new('RGBA',(FW*N,FH),(0,0,0,0))
    for i,f in enumerate(frames): sheet.paste(f,(i*FW,0))
    sheet.save(f'{who}-walk-sheet.png')
    json.dump(qa,open(f'_rig/qa-{who}.json','w'),indent=1)
    return frames,qa

if __name__=='__main__':
    for who in (sys.argv[1:] or ['kuro','yuki']):
        fr,qa=run(who)
        print(who,'done')
