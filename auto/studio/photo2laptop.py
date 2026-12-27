"""한 장의 노트북 정면 사진 -> 화면면·키보드면 텍스처 (추가 비용 0원, 로컬 처리).
밝은 배경에서 펼친 노트북의 윤곽은 육각형이다. 표준 육각형에서 출발해
'안쪽은 제품, 바깥쪽은 배경'인 경계에 여섯 꼭짓점을 맞춘 뒤 윗면과 아랫면을 정면으로 편다."""
import cv2,numpy as np,json,sys
T0=np.float32([[.13,.10],[.87,.10],[.88,.63],[.98,.93],[.02,.93],[.12,.63]])   # TL TR hingeR frontR frontL hingeL
def backdrop(a):
    H,W=a.shape[:2];lab=cv2.cvtColor(a,cv2.COLOR_BGR2LAB).astype(np.float32);g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
    Y,X=np.mgrid[0:H,0:W].astype(np.float32);x=X/W-.5;y=Y/H-.5;B=np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
    e=np.zeros((H,W),bool);m=max(5,int(.035*min(H,W)));e[:m//2+2]=True;e[:int(.6*H),:m]=e[:int(.6*H),-m:]=True
    d=np.zeros((H,W),np.float32)
    for c,k in((0,.8),(1,2.),(2,2.)):
        w=e.copy()
        for _ in range(3):
            q=np.linalg.lstsq(B[w],lab[...,c][w],rcond=None)[0];r=np.abs(lab[...,c]-B@q);w=e&(r<max(2,2.2*np.median(r[w])))
        d+=(k*(lab[...,c]-B@q))**2
    return np.sqrt(d),g
def fit(im,verbose=False):
    h,w=im.shape[:2];s=900/max(h,w);a=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);H,W=a.shape[:2]
    d,g=backdrop(a);d=np.minimum(d,42);gx=cv2.Sobel(g.astype(np.float32),5,1,0);gy=cv2.Sobel(g.astype(np.float32),5,0,1)
    maps={}
    def score(q,sg):
        if sg not in maps: maps[sg]=(cv2.GaussianBlur(d,(0,0),sg),cv2.GaussianBlur(gx,(0,0),sg*.7),cv2.GaussianBlur(gy,(0,0),sg*.7))
        D,GX,GY=maps[sg];tot=0;off=max(2.5,1.7*sg)
        for i in range(6):
            p,r=q[i],q[(i+1)%6];v=r-p;L=np.hypot(*v)
            if L<20: return -1e9
            n=np.float32([v[1],-v[0]])/L;t=np.linspace(.07,.93,44,dtype=np.float32)[:,None];m=p+v*t
            def at(M,z): return cv2.remap(M,z[None,:,0].astype(np.float32),z[None,:,1].astype(np.float32),1,borderMode=cv2.BORDER_REPLICATE)[0]
            ins,out=at(D,m-n*off),at(D,m+n*off);edge=np.abs(at(GX,m)*n[0]+at(GY,m)*n[1])
            wt=1.3 if i in(0,3) else 1
            tot+=wt*(np.clip(ins-1.25*out,-25,28).mean()+.10*np.minimum(edge,110).mean()+ .5*np.quantile(np.clip(ins-out,-25,25),.2))
        out=np.maximum(0,q-[W-1,H-1]).sum()+np.maximum(0,-q).sum()
        bad=abs(np.polyval([1],0)*(q[0,1]-q[1,1]))*.02+abs((q[0,0]+q[1,0])-(q[2,0]+q[5,0]))*.03
        ll,lr=q[5,1]-q[0,1],q[2,1]-q[1,1];dl,dr=q[4,1]-q[5,1],q[3,1]-q[2,1];hw=q[2,0]-q[5,0]
        for up,dn in((ll,dl),(lr,dr)): bad+=220*max(0,.40-dn/max(up,1))+220*max(0,dn/max(up,1)-.85)
        bad+=1.1*max(0,abs(dl-dr)-.02*W)+.8*max(0,abs(ll-lr)-.03*W)
        bad+=1.2*(max(0,q[5,0]-q[4,0]<.04*hw)*20+max(0,q[3,0]-q[2,0]<.04*hw)*20)
        return tot-out*.6-bad
    best=None
    for sx,sy,dy in((1,1,0),(1.03,1.1,.02),(.95,.95,-.03),(1.0,1.12,-.05),(1.0,.9,.05)):
        q=((T0-.5)*[sx,sy]+.5+[0,dy])*[W,H];q=q.astype(np.float32)
        for sg,steps in((9,(40,20,10)),(5,(24,12,6)),(2.5,(10,5,2.5)),(1.2,(3,1.5,.7,.35))):
            for st in steps:
                cur=score(q,sg)
                for _ in range(24):
                    moved=False
                    for idx in([0],[1],[2],[3],[4],[5],[0,1],[3,4],[2,5],[0,5],[1,2],[2,3],[4,5]):
                        for dx_,dy_ in((st,0),(-st,0),(0,st),(0,-st)):
                            z=q.copy();z[idx]+=np.float32([dx_,dy_]);k=score(z,sg)
                            if k>cur+1e-4:q,cur,moved=z,k,True
                    if not moved:break
        k=score(q,2.5)
        if best is None or k>best[0]:best=(k,q)
    return best[1]/s,best[0]
if __name__=='__main__':
    im=cv2.imread(sys.argv[1]);q,k=fit(im);print(round(float(k),1),json.dumps(np.round(q,1).tolist()))
    if len(sys.argv)>2:
        v=im.copy();cv2.polylines(v,[q.astype(np.int32)],True,(0,0,255),5);cv2.imwrite(sys.argv[2],cv2.resize(v,None,fx=.33,fy=.33,interpolation=cv2.INTER_AREA))
