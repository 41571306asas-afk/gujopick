"""python3 encode.py Bl 2 out.mp4 poster.jpg : edge smoothing, in-between frames, scroll-friendly h264 (keyframe every 8)"""
import sys,os,glob,cv2,numpy as np,subprocess
ROOT=os.path.dirname(os.path.abspath(__file__))+'/'
from interp import mid
K,mul,out,poster=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4];crf=sys.argv[5] if len(sys.argv)>5 else '21'
F=sorted(glob.glob(f'{ROOT}render/f/{K}/*.jpg'));cv2.setNumThreads(2)
def aa(im):   # average along the edge direction: removes stair steps, keeps the edge itself sharp
    h,w=im.shape[:2];g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),.8);gx=cv2.Sobel(g,5,1,0);gy=cv2.Sobel(g,5,0,1)
    a,b,c=[cv2.GaussianBlur(z,(0,0),2.2) for z in(gx*gx,gx*gy,gy*gy)];th=.5*np.arctan2(2*b,a-c);tx,ty=-np.sin(th),np.cos(th);d=np.sqrt((a-c)**2+4*b*b);coh=d/(a+c+1e-3);wt=np.clip((coh-.55)/.3,0,1)*np.clip((np.sqrt(a+c)-26)/60,0,1);wt=cv2.GaussianBlur(wt,(0,0),.8)
    if wt.max()<.02: return im
    Y,X=np.mgrid[0:h,0:w].astype(np.float32);s=im.astype(np.float32)*.22;W=.22
    for t,k in((-3.4,.09),(-2.2,.14),(-1.1,.16),(1.1,.16),(2.2,.14),(3.4,.09)): s+=k*cv2.remap(im,X+tx*t,Y+ty*t,1,borderMode=cv2.BORDER_REPLICATE);W+=k
    s/=W;return (im+(s-im)*wt[...,None]).clip(0,255).astype(np.uint8)
h,w=cv2.imread(F[0]).shape[:2]
P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','24','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf',crf,'-g','8','-keyint_min','8','-sc_threshold','0','-bf','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',out],stdin=subprocess.PIPE)
p=None;n=0
for f in F:
    c=aa(cv2.imread(f))
    if p is not None:
        for k in range(1,mul): P.stdin.write(mid(p,c,k/mul).tobytes());n+=1
    else: cv2.imwrite(poster,c,[1,84])
    P.stdin.write(c.tobytes());n+=1;p=c
P.stdin.close();P.wait();print(K,n,'frames')
