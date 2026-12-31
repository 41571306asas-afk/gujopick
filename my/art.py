# 로그인 전 화면의 그림 두 장을 공식 로고(brand/logo-cutout.png)에서 만든다. 로고를 바꾸면 다시 돌린다: python3 my/art.py
from PIL import Image,ImageFilter,ImageOps
c=Image.open('brand/logo-cutout.png').convert('RGBA');solid=c.split()[3].point(lambda v:255 if v>250 else 0)
# 동그란 프로필: 흰 바탕에 바탕을 뺀 로고
cx,cy,R=491,489,640
f=Image.new('RGB',(2*R,2*R),'#ffffff');f.paste(c,(R-cx,R-cy),c);f.resize((400,400),Image.LANCZOS).save('my/face.webp',quality=90,method=6)
# 배너: 로고의 블록을 희게 바꿔 크게 깐다. 가운데는 프로필 자리라 비운다
g=ImageOps.autocontrast(c.convert('L'),mask=solid);ch=lambda lo:g.point(lambda v:int(lo+v*(255-lo)/255));P=Image.merge('RGB',(ch(236),ch(238),ch(242)))
W,H=1600,683;b=Image.new('RGB',(W,H),'#eff1f4');A=(112,156,456,500);B=(522,72,868,418)
def put(x,y,s,crop):
    p=P.crop(crop).resize((s,s),Image.LANCZOS);m=solid.crop(crop).resize((s,s),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))
    d=Image.new('L',(W,H),0);d.paste(m,(x+int(s*.07),y+int(s*.12)));d=d.filter(ImageFilter.GaussianBlur(s*.09)).point(lambda v:int(v*.15));b.paste(Image.new('RGB',(W,H),'#66717f'),(0,0),d);b.paste(p,(x,y),m)
put(-150,60,335,A);put(250,300,335,A);put(1035,165,335,B);put(1420,330,335,A)
b.filter(ImageFilter.GaussianBlur(4)).resize((1200,512),Image.LANCZOS).save('my/cover.webp',quality=88,method=6)
