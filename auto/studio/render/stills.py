import sys,subprocess;from lib import *
import heroB as B
def tone(a,H,W,ex=1.25,bl=.18):
    q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA);b=cv2.resize(cv2.GaussianBlur(q,(0,0),H/360)*.45+cv2.GaussianBlur(q,(0,0),H/70)*.35+cv2.GaussianBlur(q,(0,0),H/28)*.2,(W,H),interpolation=cv2.INTER_CUBIC);a=(a+b*bl)*ex;x=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);x=np.clip(srgb(x),0,1);return x*x*(3-2*x)*.22+x*.78
W,H,spp=1600,1200,int(sys.argv[1]) if len(sys.argv)>1 else 40
if len(sys.argv)>2: W,H=W//int(sys.argv[2]),H//int(sys.argv[2])
P=('gram','rog','pen9','book5');s,O=B.head(None,W,H,spp,prods=P)
def lap(k,pos,yaw,phi,on):
    L=O[k];M=mat4(pos,np.radians(yaw))@mat4((0,0,-L['D']/2),0);Ml=M@lidm(L,phi);return inst(L['mesh'][0],M)+inst(L['mesh'][1],Ml)+screen(L,Ml,L['scrtex'],np.float32((1,1.02,1.06))*on)
def rig(k1,k2,sw=0): return light((-.1+sw,1.15,-.55),(.85,0,0),(0,.09,.05),np.float32((.75,.9,1.0))*6.,4)+light((.15,.62,-1.05),(.75,0,0),(0,.05,.05),np.float32(k1)*8,4)+light((-1.1,.34,.25),(0,.26,0),(-.02,0,.16),np.float32(k2)*9,4)+light((1.05,.40,-.75),(.0,.40,0),(-.010,0,-.013),np.float32(k1)*46,4)
fog='fog .006 .013 .017 .10 .30\nwet .62\ntime 1\n'
def cam(tgt,yaw,d,h,f,ap=.0036,sx=0,sy=0,fd=None):
    y=np.radians(yaw);t=np.float32(tgt);e=t+np.float32((np.sin(y)*d,h,np.cos(y)*d));return f'cam {v3(e)} {v3(t)} {f} {fd or d-.03} {ap} {sx} {sy}\n'
S={'gram':'clear\nenvrot 0\n'+inst(0,np.eye(4))+lap('gram',(0,0,0),0,112,2.0)+rig((.10,.75,1.),(1.,.34,.07))+fog+cam((0,.10,-.03),-27,1.14,.17,32,sy=-.11),
'rog':'clear\nenvrot .30\n'+inst(0,np.eye(4))+lap('rog',(0,0,0),0,110,3.2)+rig((1.,.10,.42),(.22,.35,1.))+light((0,.0065,.128),(.17,0,0),(0,.0,.004),np.float32((1.,.12,.75))*60,1)+fog+cam((0,.12,-.03),25,1.26,.20,33,sy=-.11),
'pen9':'clear\nenvrot .62\n'+inst(0,np.eye(4))+lap('pen9',(0,0,0),0,110,1.25)+rig((1.,.42,.12),(.10,.75,1.))+fog+cam((0,.095,-.03),-24,1.02,.17,32,sy=-.11),
'room':'clear\nenvrot 0\n'+inst(0,np.eye(4))+lap('gram',(-.60,0,-.10),24,110,2.0)+lap('pen9',(-.20,0,.02),9,108,1.15)+lap('book5',(.20,0,.02),-9,110,1.2)+lap('rog',(.63,0,-.10),-24,108,3.0)+rig((.10,.75,1.),(1.,.34,.07))+light((0,1.3,.5),(1.1,0,0),(0,-.12,.2),np.float32((.8,.9,1.))*1.3,4)+fog+cam((0,.075,-.05),0,1.66,.30,47,ap=.0022,sy=-.015)}
if __name__=='__main__':
    names=sys.argv[3].split(',') if len(sys.argv)>3 else list(S)
    for n in names: s+=S[n]+f'render {ROOT}out/s_{n}.bin\n'
    subprocess.run([R+'pt','/dev/stdin'],input=s,text=True,check=True)
    for n in names:
        a=readout(f'{ROOT}out/s_{n}.bin')[...,:3].copy();x=tone(a,H,W);cv2.imwrite(f'{ROOT}out/s_{n}.png',(x*255).astype(np.uint8)[...,::-1])
