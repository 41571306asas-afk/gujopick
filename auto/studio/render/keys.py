import cv2,numpy as np,json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';T=ROOT+'tex/'
# rows: (y0,y1,[x edges...]) measured on the flattened deck pictures, in 900x360 crop units
C={'gram':(81,96,1976,738),'book5':(102,103,1946,845),'pen9':(82,139,1966,892),'rog':(102,167,1946,813)}
def r(y0,y1,*e): return [(a,y0,b,y1) for a,b in e]
def run(y0,y1,x,ws,g): 
    o=[]
    for w in ws: o.append((x,y0,x+w,y1));x+=w+g
    return o
K={}
np3=[(760,799),(805.5,844.5),(850,888)]
def num(y0,y1): return [(a,y0,b,y1) for a,b in np3]
K['gram']=run(10,41.5,8,[43]+[41.6]*12+[39,39.5,37],5.5)[:16]+num(10,41.5)+run(53.5,101,8,[34]+[47]*12+[75],5.6)+num(53.5,101)+run(111.5,157,8,[60]+[47]*12+[47],5.6)+num(111.5,157)+run(168.5,214,8,[74]+[47]*11+[82],5.6)+num(168.5,214)+run(226.5,272,8,[99]+[47]*10+[112],5.6)+num(226.5,272)+run(287,344,8,[46,48,48,61,233,63,46],5.8)+[(600,320,644,347),(650,294,694,317.5),(650,320,694,347),(700,320,745,347)]+num(288,345)
json.dump([],open(T+'x.json','w'))
import sys
for k in K:
    x0,y0,x1,y1=C[k];t=cv2.imread(T+k+'-deck.png');H,W=t.shape[:2];o=[]
    for a,b,c,d in K[k]: o.append([(x0+a*(x1-x0)/900)/W,(y0+b*(y1-y0)/360)/H,(x0+c*(x1-x0)/900)/W,(y0+d*(y1-y0)/360)/H])
    json.dump(o,open(T+k+'-keys.json','w'))
    for a,b,c,d in o: cv2.rectangle(t,(int(a*W),int(b*H)),(int(c*W),int(d*H)),(0,140,255),3)
    cv2.imwrite(ROOT+'out/keys.jpg',cv2.convertScaleAbs(t[60:780],alpha=1.6))
