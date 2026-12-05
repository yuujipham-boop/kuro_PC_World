import sys; sys.path.insert(0,'_tools'); sys.path.insert(0,'_rig')
import numpy as np, cv2, math
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from legs import extract_legs, split_legs, leg_parts

def smooth(x): x=np.clip(x,0,1); return x*x*(3-2*x)

class Curve:
    def __init__(s,P0,th1,th2,L1,L2,w=28):
        v=np.arange(0,L1+L2+1,0.5)
        th=th1+(th2-th1)*smooth((v-(L1-w))/(2*w))
        d=np.stack([np.sin(th),np.cos(th)],1)
        pos=np.zeros((len(v),2)); pos[0]=P0
        pos[1:]=P0+np.cumsum(d[:-1]*0.5,0)
        s.v=v; s.th=th; s.C=pos; s.N=np.stack([np.cos(th),-np.sin(th)],1); s.end=pos[-1]; s.end_th=th[-1]

class Leg:
    U=75
    def __init__(s,a,mask,who,ext=50):
        shoe,shin=leg_parts(a,mask,who)
        s.who=who
        ys,xs=np.where(shin); ymin=ys.min()
        top=shin&(np.arange(a.shape[0])[:,None]<=ymin+10)
        T0=np.array([np.where(top)[1].mean(),np.where(top)[0].mean()])
        nearsh=ndi.binary_dilation(shoe,iterations=7)&shin
        A=np.array([np.where(nearsh)[1].mean(),np.where(nearsh)[0].mean()])
        # centerline
        rows=np.arange(int(T0[1]),int(A[1]))
        cl=[]
        for y in rows:
            xx=np.where(shin[y])[0]
            if len(xx): cl.append((xx.mean(),y))
        cl=np.array(cl)
        def seg_d(P,a_,b_):
            ab=b_-a_; t=np.clip(((P-a_)@ab)/(ab@ab),0,1); return np.linalg.norm(P-(a_+t[:,None]*ab),axis=1)
        best=None
        for i in range(int(.3*len(cl)),int(.7*len(cl))):
            K=cl[i]; e=(np.minimum(seg_d(cl,T0,K),seg_d(cl,K,A))**2).sum()
            if best is None or e<best[0]: best=(e,K)
        K=best[1]
        d1=(K-T0)/np.linalg.norm(K-T0); Hj=T0-ext*d1
        s.Hj,s.K,s.A=Hj,K,A
        s.L1=np.linalg.norm(K-Hj); s.L2=np.linalg.norm(A-K)
        th=lambda p,q: math.atan2((q-p)[0],(q-p)[1])
        s.th1,s.th2=th(Hj,K),th(K,A)
        src=Curve(Hj,s.th1,s.th2,s.L1,s.L2)
        # canonical leg
        rgba=a.astype(np.float32).copy(); rgba[...,:3]*=rgba[...,3:4]/255.
        m=(shin&~ndi.binary_dilation(shoe,iterations=0)) 
        rgba[~shin]=0
        # allow 8px overlap into shoe for seam
        ov=ndi.binary_dilation(shin,iterations=0)
        U=s.U; nv=int(src.v[-1])+12
        vv=np.arange(nv)[:,None].astype(np.float32); uu=np.arange(-U,U+1)[None,:].astype(np.float32)
        idx=np.minimum((vv*2).astype(int),len(src.v)-1)[:,0]
        C=src.C[idx]; N=src.N[idx]
        # extend beyond end linearly
        mapx=(C[:,0:1]+uu*N[:,0:1]).astype(np.float32); mapy=(C[:,1:2]+uu*N[:,1:2]).astype(np.float32)
        can=cv2.remap(rgba,mapx,mapy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
        # fill-up extrusion
        al=can[...,3]
        first=np.full(can.shape[1],-1)
        for j in range(can.shape[1]):
            r=np.where(al[:,j]>180)[0]
            if len(r): first[j]=r[0]
        vtop=np.min(first[first>=0])
        for j in range(can.shape[1]):
            if first[j]>=0 and first[j]<=vtop+60:
                can[:first[j],j]=can[min(first[j]+10,can.shape[0]-1),j]
        s.canon=can
        # foot
        ys2,xs2=np.where(shoe); pts=np.stack([xs2,ys2],1).astype(float); c=pts.mean(0)
        u_,sv,vt=np.linalg.svd(pts-c,full_matrices=False); ax=vt[0]
        if ax[0]<0: ax=-ax
        s.phi=math.atan2(ax[1],ax[0])
        fr=a.astype(np.float32).copy(); fr[...,:3]*=fr[...,3:4]/255.; fr[~shoe]=0
        s.foot_src=fr; s.shoe=shoe
        # canonical foot: rotate by -phi about A -> flat
        FW,FH=360,300; piv=np.array([120.,120.])
        R=np.array([[math.cos(-s.phi),-math.sin(-s.phi)],[math.sin(-s.phi),math.cos(-s.phi)]])
        M=np.zeros((2,3)); M[:,:2]=R; M[:,2]=piv-R@A
        s.foot=cv2.warpAffine(fr,M,(FW,FH),flags=cv2.INTER_LINEAR,borderValue=0); s.fpiv=piv
        # sole depth: lowest y offset from pivot for angle psi
        yy,xx=np.where(s.foot[...,3]>128); s.fpts=np.stack([xx,yy],1).astype(float)-piv
    def sole(s,psi):
        c,sn=math.cos(psi),math.sin(psi)
        y=s.fpts[:,0]*sn+s.fpts[:,1]*c
        return y.max()
    def contact_dx(s,psi):
        c,sn=math.cos(psi),math.sin(psi)
        x=s.fpts[:,0]*c-s.fpts[:,1]*sn; y=s.fpts[:,0]*sn+s.fpts[:,1]*c
        m=y>=y.max()-5
        return x[m].mean()
    def render(s,Hd,th1,th2,psi,canvas_shape):
        H,W=canvas_shape
        cv_=Curve(Hd,th1,th2,s.L1,s.L2)
        out=np.zeros((H,W,4),np.float32)
        x0=int(max(0,cv_.C[:,0].min()-s.U-6)); x1=int(min(W,cv_.C[:,0].max()+s.U+6))
        y0=int(max(0,cv_.C[:,1].min()-s.U-6)); y1=int(min(H,cv_.C[:,1].max()+s.U+6))
        gy,gx=np.mgrid[y0:y1,x0:x1]; P=np.stack([gx.ravel(),gy.ravel()],1).astype(np.float32)
        tree=cKDTree(cv_.C); dist,k=tree.query(P)
        u=((P-cv_.C[k])*cv_.N[k]).sum(1); v=cv_.v[k]
        ok=(np.abs(u)<=s.U)&(dist<=s.U+2)&(k>0)&(k<len(cv_.v)-1)
        mx=np.where(ok,u+s.U,-10).astype(np.float32).reshape(gx.shape); my=np.where(ok,v,-10).astype(np.float32).reshape(gx.shape)
        # fix: canonical rows index = v (1px per row)
        part=cv2.remap(s.canon,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0)
        out[y0:y1,x0:x1]=part
        # foot
        R=np.array([[math.cos(psi),-math.sin(psi)],[math.sin(psi),math.cos(psi)]])
        M=np.zeros((2,3)); M[:,:2]=R; M[:,2]=cv_.end-R@s.fpiv
        # warp foot into canvas: dest=M*src ; use warpAffine with M directly
        ft=cv2.warpAffine(s.foot,M,(W,H),flags=cv2.INTER_LINEAR,borderValue=0)
        out=ft+out*(1-ft[...,3:4]/255.)
        return out,cv_

def over(dst,src):
    return src+dst*(1-src[...,3:4]/255.)


def keyframe_interp(p,keys):
    ks=np.array([k[0] for k in keys]); vs=np.array([k[1] for k in keys])
    # smooth periodic interpolation
    x=np.interp(p,ks,vs)
    return x

PSI=[(0,-15),(0.12,0),(0.40,0),(0.60,35),(0.75,15),(0.9,-5),(1.0,-15)]

def build_body(a,keep):
    body=a.astype(np.float32).copy()
    er=ndi.binary_dilation(keep,iterations=2)
    body[er]=0
    body[...,:3]*=body[...,3:4]/255.
    return body

def affine_rot(Pv,rho,tx,ty):
    R=np.array([[math.cos(rho),-math.sin(rho)],[math.sin(rho),math.cos(rho)]])
    M=np.zeros((2,3)); M[:,:2]=R; M[:,2]=np.array([Pv[0]+tx,Pv[1]+ty])-R@np.array(Pv); return M,R

def solve_pose(Hd,T,L1,L2):
    d=T-Hd; dist=np.linalg.norm(d); dist=np.clip(dist,abs(L1-L2)+1,(L1+L2)*0.999)
    thd=math.atan2(d[0],d[1])
    cosa=(L1**2+dist**2-L2**2)/(2*L1*dist); al=math.acos(np.clip(cosa,-1,1))
    th1=thd+al
    K=Hd+L1*np.array([math.sin(th1),math.cos(th1)])
    th2=math.atan2((T-K)[0],(T-K)[1])
    return th1,th2
