import cv2,numpy as np,json,os
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs("out",exist_ok=True)
P={'gram':dict(dim=(356,223),lid=[(337,278),(1992,251),(2015,1279),(341,1296)],deck=[(342,1307),(2016,1290),(2303,1841),(130,1854)]),
'book5':dict(dim=(312,224),lid=[(258,48),(2103,33),(2137,1316),(252,1333)],deck=[(249,1338),(2145,1320),(2465,1801),(6,1826)]),
'pen9':dict(dim=(310,211),lid=[(241,49),(2052,39),(2039,1177),(257,1183)],deck=[(251,1196),(2036,1196),(2271,1980),(17,1968)]),
'rog':dict(dim=(395,268),lid=[(161,37),(2045,29),(2034,1186),(190,1229)],deck=[(188,1248),(2035,1213),(2239,1959),(32,1981)])}
for k,p in P.items():
    im=cv2.imread(f'photo/{k}.jpg');W=2048;H=int(round(W*p['dim'][1]/p['dim'][0]))
    D=np.float32([[0,0],[W,0],[W,H],[0,H]])
    for part in('lid','deck'):
        M=cv2.getPerspectiveTransform(np.float32(p[part]),D);t=cv2.warpPerspective(im,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
        cv2.imwrite(f'tex/{k}-{part}.png',t)
    p['H']=H
json.dump(P,open('tex/quads.json','w'))
a=[np.vstack([cv2.resize(cv2.imread(f'tex/{k}-{q}.png'),(620,420),interpolation=cv2.INTER_AREA) for q in('lid','deck')]) for k in P]
cv2.imwrite('out/r.jpg',np.vstack([np.hstack(a[:2]),np.hstack(a[2:])]))
