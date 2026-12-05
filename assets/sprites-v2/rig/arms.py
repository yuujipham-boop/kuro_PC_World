import numpy as np, math
from scipy import ndimage as ndi
ARMS={
 'yuki':{'near':dict(S=(540,520),H=(668,668),cut=0.35,lat=52,ext=22),
         'far':dict(S=(400,540),H=(235,722),cut=0.30,lat=54,ext=22)},
 'kuro':{'near':dict(S=(595,590),H=(668,690),cut=0.45,lat=46,ext=22),
         'far':dict(S=(335,640),H=(250,745),cut=0.35,lat=44,ext=22)},
}
def arm_masks(a,keep,who,which):
    c=ARMS[who][which]; S=np.array(c['S'],float); H=np.array(c['H'],float)
    L=np.linalg.norm(H-S); d=(H-S)/L; P=S+c['cut']*(H-S)
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]
    rx=xx-P[0]; ry=yy-P[1]
    dd=rx*d[0]+ry*d[1]; lat=np.abs(rx*d[1]-ry*d[0])
    alive=(a[...,3]>10)&~ndi.binary_dilation(keep,iterations=2)&(yy<800)
    sel=alive&(lat<c['lat'])&(dd<L*1.0)
    beyond=sel&(dd>0)
    ext=sel&(dd>-c['ext'])
    lab,n=ndi.label(beyond); 
    if n>1:
        sz=ndi.sum(beyond,lab,range(1,n+1)); beyond=lab==(np.argmax(sz)+1)
    ext=ext&ndi.binary_dilation(beyond,iterations=c['ext']+3)
    return beyond,ext,P
