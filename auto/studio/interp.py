"""fill missing in-between frames from their neighbours with dense optical flow"""
import cv2,numpy as np
D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);D.setFinestScale(1)
def flow(a,b):
    s=.5;ga,gb=[cv2.cvtColor(cv2.resize(cv2.convertScaleAbs(cv2.LUT(x,LUT)),None,fx=s,fy=s,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY) for x in(a,b)]
    f=D.calc(ga,gb,None);f=cv2.medianBlur(f,5) if False else cv2.GaussianBlur(f,(0,0),2);return cv2.resize(f,(a.shape[1],a.shape[0]))/s
LUT=np.uint8([255*(i/255)**.55 for i in range(256)])
def mid(a,b,t=.5):
    f,g=flow(a,b),flow(b,a);h,w=a.shape[:2];Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    # flows at time t, then warp both ways and blend by consistency
    ft0=-(1-t)*t*f+t*t*g;ft1=(1-t)**2*f-t*(1-t)*g
    A=cv2.remap(a,X+ft0[...,0],Y+ft0[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32);B=cv2.remap(b,X+ft1[...,0],Y+ft1[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    return (A*(1-t)+B*t).clip(0,255).astype(np.uint8)
if __name__=='__main__':
    p='r/f/Bl/%03d.jpg'
    for i in(9,21,31,55): 
        a,m,b=[cv2.imread(p%k) for k in(i-1,i,i+1)];z=mid(a,b);print(i,round(cv2.PSNR(m,z),1),'blend',round(cv2.PSNR(m,cv2.addWeighted(a,.5,b,.5,0)),1),'neighbour',round(cv2.PSNR(m,a),1))
        if i==21: cv2.imwrite('out/i.jpg',np.vstack([m[350:900,900:1800],z[350:900,900:1800]]))
