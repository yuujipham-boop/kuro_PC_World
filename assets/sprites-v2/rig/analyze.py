import sys; sys.path.insert(0,'_tools')
import numpy as np, cv2
from PIL import Image
from key import key_green
from scipy import ndimage as ndi

def load(n):
    im=key_green(f'_gen/{n}.jpg'); return np.array(im)

def hem_cut(a, who):
    rgb=a[...,:3].astype(int); al=a[...,3]>128
    r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]; lum=(r+g+b)//3
    H,W=al.shape
    if who=='yuki':
        sk=(b>r+18)&(lum<120)&al
        y0,y1=700,1000
    else:
        sk=(r>215)&(g>215)&(b>215)&al    # lace/apron white
        y0,y1=800,1000
    cut=np.full(W,np.nan)
    for x in range(W):
        ys=np.where(sk[y0:y1,x])[0]
        if len(ys): cut[x]=y0+ys.max()
    return cut,sk

if __name__=='__main__':
    who=sys.argv[1]; n=sys.argv[2]
    a=load(n); cut,sk=hem_cut(a,who)
    xs=np.where(~np.isnan(cut))[0]; print(xs.min(),xs.max(), np.nanmin(cut),np.nanmax(cut))
    vis=a.copy(); bg=np.full(a.shape[:2]+(3,),120,np.uint8)
    al=a[...,3:4]/255.; out=(a[...,:3]*al+bg*(1-al)).astype(np.uint8)
    for x in xs: out[int(cut[x]),x]=(255,0,0)
    Image.fromarray(out).crop((100,700,800,1100)).save(f'/tmp/hem-{n}.png')
