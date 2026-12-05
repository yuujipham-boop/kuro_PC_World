import sys; sys.path.insert(0,'_tools'); sys.path.insert(0,'_rig')
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from analyze import load, hem_cut

def extract_legs(who, name):
    a=load(name); H,W=a.shape[:2]
    cut,sk=hem_cut(a,who)
    xs=np.where(~np.isnan(cut))[0]
    c=cut.copy(); c[:xs.min()]=c[xs.min()]; c[xs.max()+1:]=c[xs.max()]
    nn=np.isnan(c); c[nn]=np.interp(np.where(nn)[0],np.where(~nn)[0],c[~nn])
    yy=np.arange(H)[:,None]
    legm=(a[...,3]>10)&(yy>c[None,:]+3)
    lab,n=ndi.label(legm); sizes=ndi.sum(legm,lab,range(1,n+1))
    bottoms=ndi.maximum(yy*np.ones_like(lab),lab,range(1,n+1))
    keep=np.isin(lab,[i+1 for i,(s_,b_) in enumerate(zip(sizes,bottoms)) if s_>5000 and b_>950])
    return a,keep,c

def split_legs(keep):
    er=ndi.binary_erosion(keep,iterations=7)
    lab,n=ndi.label(er); sizes=ndi.sum(er,lab,range(1,n+1))
    order=np.argsort(sizes)[::-1][:2]
    ids=[order[0]+1,order[1]+1]
    cx=[ndi.center_of_mass(lab==i)[1] for i in ids]
    far,near=(ids[0],ids[1]) if cx[0]<cx[1] else (ids[1],ids[0])
    seeds=np.zeros(keep.shape,np.int32); seeds[lab==far]=1; seeds[lab==near]=2
    d,idx=ndi.distance_transform_edt(seeds==0,return_indices=True)
    full=seeds[idx[0],idx[1]]
    return keep&(full==1), keep&(full==2)

if __name__=='__main__':
    who,name=sys.argv[1],sys.argv[2]
    a,keep,c=extract_legs(who,name)
    far,near=split_legs(keep)
    print(far.sum(),near.sum())
    vis=np.full(a.shape[:2]+(3,),130,np.uint8); al=a[...,3:4]/255.
    vis=(a[...,:3]*al+vis*(1-al)).astype(np.uint8)
    vis[far]=(vis[far]*0.5+np.array([255,0,0])*0.5).astype(np.uint8)
    vis[near]=(vis[near]*0.5+np.array([0,0,255])*0.5).astype(np.uint8)
    Image.fromarray(vis).crop((150,760,750,1100)).save(f'/tmp/split-{name}.png')


def leg_parts(a, mask, who):
    rgb=a[...,:3].astype(int); r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]; lum=(r+g+b)//3
    if who=='yuki': dark=(lum<95)
    else: dark=(lum<62)&((r-b)<7)
    dark=dark&mask
    ys,xs=np.where(mask); ymin,ymax=ys.min(),ys.max()
    dark[:int(ymin+0.45*(ymax-ymin))]=False
    op=ndi.binary_opening(dark,structure=np.ones((5,5)),iterations=2)
    lab,n=ndi.label(op); sizes=ndi.sum(op,lab,range(1,n+1)); shoe=lab==(np.argmax(sizes)+1)
    shoe=ndi.binary_dilation(shoe,iterations=4)&mask
    shin=mask&~shoe
    return shoe,shin
