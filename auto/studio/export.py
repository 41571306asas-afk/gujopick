import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+('/render' if os.path.isdir(os.path.dirname(os.path.abspath(__file__))+'/render') else ''));from lib import *
from PIL import Image
import subprocess
O=ROOT+'../clients/it49/';P=[]
def rd(p):
    with open(p,'rb') as f: w,h,c,_=struct.unpack('4i',f.read(16));return np.frombuffer(f.read(),np.float32).reshape(h,w,c)
def save(a,p,w,q): im=Image.fromarray((np.clip(srgb(a),0,1)*255).astype(np.uint8));im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS);im.save(p,quality=q,method=6);return os.path.getsize(p)//1024
info={'book5':('갤럭시북5 프로 14','실물 사진','NT940XHA-KC51G'),'gram':('LG 그램 15','실물 사진','15Z90RT-GA50K'),'pen9':('노트북9 Pen 13','실물 사진','NT930XBV-A58A'),'rog':('ROG 스트릭스 17','실물 사진','G713QM')}
G={'book5':('#3f62d8',.42,1.0,.62,.36),'gram':('#2a22c8',.45,1.35,.35,.44),'pen9':('#8a7560',.22,.95,.62,.34),'rog':('#4a5fae',.34,1.7,.25,.48)}
m={q:i for i,q in enumerate(('deck','side','dark','back','lid','floor','key'))}
for k in('book5','gram','pen9','rog'):
    if not os.path.exists(f'{R}{k}-deck.tex'): laptop(k,None,m)
    d=rd(f'{R}{k}-deck.tex').copy();l=rd(f'{R}{k}-lid.tex').copy()/.8;x0,y0,x1,y1=snap(k);s=rd(f'{R}{k}-scr.tex');l[y0:y1,x0:x1]=np.minimum(s,1)
    a=save(d,O+k+'-deck.webp',1600,84);b=save(l,O+k+'-lid.webp',1600,84);H,W=l.shape[:2]
    im=Image.open(f'{ROOT}photo/{k}.jpg').convert('RGB');z=Q[k]['lid'];cx=(z[0][0]+z[1][0])/2;w=z[1][0]-z[0][0];c=w*.52;cy=z[0][1]+w*.42;im.crop((int(cx-c),int(max(0,cy-c*.92)),int(cx+c),int(max(0,cy-c*.92)+2*c))).resize((144,144),Image.LANCZOS).save(O+k+'-thumb.webp',quality=84)
    bd=np.median(d[int(.86*d.shape[0]):int(.95*d.shape[0]),160:600].reshape(-1,3),0)*1.05;hx='#%02x%02x%02x'%tuple(int(v*255) for v in srgb(bd));dim=Q[k]['dim'];g=G[k]
    P.append(dict(name=info[k][0],note=info[k][1],model=info[k][2],thumb=k+'-thumb.webp',deck=k+'-deck.webp',lid=k+'-lid.webp',w=dim[0]/1000,d=dim[1]/1000,th={'gram':.0135,'book5':.0098,'pen9':.0120,'rog':.0205}[k],lt={'gram':.0046,'book5':.0042,'pen9':.0046,'rog':.0068}[k],rc={'gram':.0085,'book5':.0100,'pen9':.0125,'rog':.0050}[k],body=hx,screen=[round(x0/W,4),round(y0/H,4),round(x1/W,4),round(y1/H,4)],glow=g[0],glowPower=g[1],bright=g[2],metal=g[3],rough=g[4]));print(k,a,b,hx)
sys.path.insert(0,ROOT+'..');import wordmark
M={k:k+'.mp4' for k in('film1','film1p','film2','film2p','film3','film3p')};M.update({k:k+'.jpg' for k in('poster1','poster1p','poster2','poster2p','poster3','poster3p')});M.update(intro='poster1.jpg',introTall='poster1p.jpg',panels=['p-gram.webp','p-rog.webp','p-pen9.webp'],showroom='p-room.webp',studio='studio.webp')
C=dict(id='it49',phoneLift=.72,accent='#ff5a1a',wordmark=wordmark.make('전자','마켓'),products=P,media=M,checks=[[0,'외관'],[14,'화면'],[74,'키보드'],[84,'배터리'],[92,'단자']],
 camera=[dict(p=0,angle=30,radius=7.0,height=1.9,tx=.1,ty=1.28,fov=43),dict(p=.18,angle=54,radius=7.8,height=2.5,tx=0,ty=1.22,fov=39),dict(p=.38,angle=92,radius=8.2,height=1.7,tx=.2,ty=1.2,fov=37),dict(p=.58,angle=166,radius=7.6,height=2.7,tx=-.2,ty=1.2,fov=41),dict(p=.80,angle=334,radius=7.4,height=5.4,tx=.2,ty=.85,fov=42),dict(p=1,angle=388,radius=7.0,height=2.1,tx=.1,ty=1.25,fov=42)],
 head='<meta name="description" content="전자마켓은 중고 노트북, 맥북, 태블릿을 매입합니다. 출장, 택배, 퀵, 방문 중에서 고르고 24시간 상담을 신청하세요.">\n<meta name="robots" content="noindex">',text=json.load(open(ROOT+'../clients/it49.json'))['text'])
json.dump(C,open(ROOT+'../clients/it49.json','w'),ensure_ascii=False,indent=1)
