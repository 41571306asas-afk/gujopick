# 구조픽 ME 스티커: 전부 새로 그린 벡터. 한글은 Noto Sans CJK KR Black(OFL) 외곽선으로 변환.
import json,math
from fontTools.ttLib import TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
tc=TTCollection('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc')
F=[f for f in tc.fonts if 'KR' in f['name'].getDebugName(1)][0]
gs=F.getGlyphSet();cm=F.getBestCmap();U=F['head'].unitsPerEm
def text(s,cx,cy,size,rot=0,track=-.03):
    k=size/U;w=sum(gs[cm[ord(c)]].width*k*(1+track) if c!=' ' else size*.28 for c in s);x=cx-w/2;y=cy+size*.355;o=[]
    for c in s:
        if c==' ':x+=size*.28;continue
        g=gs[cm[ord(c)]];p=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.'));g.draw(TransformPen(p,(k,0,0,-k,x,y)));o.append(p.getCommands());x+=g.width*k*(1+track)
    d=''.join(o)
    return f'<g transform="rotate({rot} {cx} {cy})"><path d="{d}" fill="FILL"/></g>'
def T(s,cx,cy,size,fill,rot=0):return text(s,cx,cy,size,rot).replace('FILL',fill)
def star(cx,cy,R,r,n,rot=-90):
    return 'M'+'L'.join(f'{cx+(R if i%2==0 else r)*math.cos(math.radians(rot+i*180/n)):.1f} {cy+(R if i%2==0 else r)*math.sin(math.radians(rot+i*180/n)):.1f}' for i in range(2*n))+'Z'
def spark(cx,cy,R,k=.16):
    q=R*k;return f'M{cx} {cy-R}Q{cx+q} {cy-q} {cx+R} {cy}Q{cx+q} {cy+q} {cx} {cy+R}Q{cx-q} {cy+q} {cx-R} {cy}Q{cx-q} {cy-q} {cx} {cy-R}Z'
HEART='M120 206C62 166 30 132 30 90C30 60 52 40 78 40C97 40 112 50 120 66C128 50 143 40 162 40C188 40 210 60 210 90C210 132 178 166 120 206Z'
def die(shape,body,sw=20,extra=''):
    # 흰 테두리가 있는 다이컷 스티커
    return f'<g filter="url(#s)"><path d="{shape}" fill="#fff" stroke="#fff" stroke-width="{sw}" stroke-linejoin="round"/>{extra}</g>{body}'
def grad(i,a,b):return f'<linearGradient id="{i}" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
SH='<filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#0b1530" flood-opacity=".28"/></filter>'
def svg(defs,body,vb='0 0 240 240'):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{vb.split()[2]}" height="{vb.split()[3]}"><defs>{SH}{defs}</defs>{body}</svg>'
def gloss(shape,a,b,hi,line=''):
    return svg(grad('g',a,b)+f'<clipPath id="c"><path d="{shape}"/></clipPath>',die(shape,f'<path d="{shape}" fill="url(#g)" stroke="url(#g)" stroke-width="3" stroke-linejoin="round"/><g clip-path="url(#c)">{hi}</g>{line}'))
S=[]
def add(c,n,s):S.append([c,n,s])
face=lambda e='#2a1a12':f'<g fill="{e}"><ellipse cx="96" cy="112" rx="7.5" ry="10"/><ellipse cx="144" cy="112" rx="7.5" ry="10"/></g><path d="M98 136Q120 158 142 136" fill="none" stroke="{e}" stroke-width="7" stroke-linecap="round"/>'
hl='<path d="M{0}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="{1}" stroke-linecap="round"/>'
# 반짝이
add('포인트','하트',gloss(HEART,'#ff6b8a','#e0174f',hl.format('52 92Q54 64 78 60',12)))
add('포인트','별',gloss('M120 26L147 88L214 95L163 139L178 205L120 170L62 205L77 139L26 95L93 88Z','#ffd84d','#ff9d0a',hl.format('92 100L64 104',11)+hl.format('100 90L108 72',11)))
sm='M120 24A96 96 0 1 1 119.9 24Z'
add('포인트','스마일',gloss(sm,'#ffe45c','#ffbf1f',hl.format('50 92Q62 58 96 46',11),face()+'<g fill="#ff8f6b" opacity=".7"><circle cx="72" cy="136" r="11"/><circle cx="168" cy="136" r="11"/></g>'))
add('포인트','번개',gloss('M138 18L56 132L110 134L90 222L186 96L130 96Z','#b8ff4d','#4fc51b',hl.format('126 48L86 108',10)))
pet=''.join(f'<ellipse cx="120" cy="66" rx="29" ry="42" transform="rotate({i*60} 120 120)"/>' for i in range(6))
add('포인트','꽃',svg('',f'<g filter="url(#s)" fill="#fff" stroke="#fff" stroke-width="20" stroke-linejoin="round">{pet}</g><g fill="#fff" stroke="#dfe6f3" stroke-width="2">{pet}</g><circle cx="120" cy="120" r="30" fill="#ffc22e"/><circle cx="111" cy="111" r="9" fill="#ffe08a"/>'))
cl=''.join(f'<path d="M120 116C84 92 74 62 92 46C106 34 120 46 120 58C120 46 134 34 148 46C166 62 156 92 120 116Z" transform="rotate({i*90} 120 118)"/>' for i in range(4))
add('포인트','네잎클로버',svg('',f'<g filter="url(#s)" fill="#fff" stroke="#fff" stroke-width="20" stroke-linejoin="round">{cl}<path d="M120 120Q124 184 158 214" fill="none"/></g><path d="M120 120Q124 184 158 214" fill="none" stroke="#1b8a4c" stroke-width="10" stroke-linecap="round"/><g fill="#2fb868">{cl}</g><g fill="none" stroke="#8fe6af" stroke-width="4" stroke-linecap="round"><path d="M120 104V74M134 118H164M120 132V162M106 118H76"/></g>'))
CR='M40 176L28 74L82 116L120 48L158 116L212 74L200 176Z'
add('포인트','왕관',gloss(CR,'#ffdf6b','#f2a100','<rect x="30" y="152" width="180" height="26" fill="#d98500"/>'+hl.format('58 118L62 142',10),'<g fill="#fff"><circle cx="78" cy="165" r="6"/><circle cx="162" cy="165" r="6"/></g><circle cx="120" cy="165" r="8" fill="#e8315b"/><g fill="#ffdf6b" stroke="#fff" stroke-width="5"><circle cx="28" cy="70" r="11"/><circle cx="120" cy="42" r="12"/><circle cx="212" cy="70" r="11"/></g>'))
STB='M120 214C60 186 34 138 44 96C52 66 88 62 120 74C152 62 188 66 196 96C206 138 180 186 120 214Z'
seeds=''.join(f'<ellipse cx="{x}" cy="{y}" rx="4" ry="6.5" fill="#ffe9a8" transform="rotate({r} {x} {y})"/>' for x,y,r in [(76,110,10),(108,104,0),(140,108,0),(170,112,-10),(88,140,8),(120,138,0),(152,142,-8),(104,170,5),(136,172,-5)])
add('포인트','딸기',svg(grad('g','#ff5a5f','#d8152f'),die(STB+'M66 70L120 88L174 70L148 50L120 22L92 50Z',f'<path d="{STB}" fill="url(#g)"/>{seeds}<path d="M60 74Q92 56 112 62Q108 40 122 24Q134 42 128 62Q152 56 180 74Q150 82 138 78Q132 96 120 102Q108 96 102 78Q90 82 60 74Z" fill="#33a852"/>')))
# 말풍선
def bub(txt,fill,ink,size,w=208,h=112,tail=1,rot=0,sub=None):
    x0=(240-w)/2;y0=52;r=34;t=f'L{104 if tail else 136} {y0+h}L{84 if tail else 156} {y0+h+36}L{76 if tail else 164} {y0+h}' if True else ''
    d=f'M{x0+r} {y0}H{x0+w-r}Q{x0+w} {y0} {x0+w} {y0+r}V{y0+h-r}Q{x0+w} {y0+h} {x0+w-r} {y0+h}H{112 if tail else 172}L{74 if tail else 178} {y0+h+36}L{76 if tail else 136} {y0+h}H{x0+r}Q{x0} {y0+h} {x0} {y0+h-r}V{y0+r}Q{x0} {y0} {x0+r} {y0}Z'
    return svg('',f'<g transform="rotate({rot} 120 120)">'+die(d,f'<path d="{d}" fill="{fill}"/>'+T(txt,120,y0+h/2,size,ink),16)+'</g>')
add('말풍선','신상',bub('신상!','#ff4f7b','#fff',66,rot=-6))
add('말풍선','오늘만',bub('오늘만','#ffe14a','#1b1b25',60,tail=0,rot=4))
add('말풍선','공구중',bub('공구중','#2457ec','#fff',60,rot=-4))
add('말풍선','예약받아요',bub('예약 OK','#c9f56a','#19301a',48,tail=0,rot=5))
bs=star(120,120,104,80,14)
def burst(a,b,fill,ink,s1,s2):return svg('',f'<g transform="rotate(-8 120 120)">'+die(bs,f'<path d="{bs}" fill="{fill}" stroke="{fill}" stroke-width="6" stroke-linejoin="round"/>'+T(a,120,104 if b else 120,s1,ink)+(T(b,120,152,s2,ink) if b else ''),16)+'</g>')
add('말풍선','무료',burst('무료','','#ff5a2b','#fff',66,0))
add('말풍선','베스트',burst('사장님','추천','#7a3ff2','#fff',42,48))
PILL='M58 78H182A42 42 0 0 1 182 162H58A42 42 0 0 1 58 78Z'
def pill(t,fill,ink,size,dotc):return svg('',die(PILL,f'<path d="{PILL}" fill="{fill}"/><circle cx="58" cy="120" r="13" fill="{dotc}"/>'+T(t,142,120,size,ink),16))
add('말풍선','영업중',pill('영업중','#10261c','#eafff2',42,'#3cf08a'))
add('말풍선','품절임박',svg('',die('M32 82H208V158H32Z',f'<rect x="32" y="82" width="176" height="76" rx="8" fill="#fff" stroke="#e02646" stroke-width="7"/>'+T('마감임박',120,120,42,'#e02646'),14).replace('<g filter','<g transform="rotate(-9 120 120)"><g filter',1)+'</g>'))
# 낙서
def ink(paths,c='#151a26',w=9):
    return svg('',f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#fff" stroke-width="{w+9}" filter="url(#s)">{paths}</g><g stroke="{c}" stroke-width="{w}">{paths}</g></g>')
add('낙서','아래 화살표',ink('<path d="M70 34C150 40 176 92 118 118C78 134 70 92 108 92C148 94 146 150 126 200"/><path d="M92 170L124 204L160 176"/>','#ff4f3a'))
add('낙서','동그라미',ink('<path d="M196 86C170 40 60 40 36 104C20 156 92 196 150 180C212 164 224 112 176 74C150 56 112 54 84 64"/>','#ff3b5c',8))
add('낙서','밑줄',ink('<path d="M24 112Q90 92 214 100Q120 112 62 138Q130 126 190 134"/>','#2457ec',10))
add('낙서','반짝임',svg('',''.join(die(spark(x,y,r),f'<path d="{spark(x,y,r)}" fill="{c}"/>',13) for x,y,r,c in [(96,132,78,'#ffc21f'),(184,66,42,'#ff7ab0'),(190,176,28,'#5b8dff')])))
add('낙서','느낌표',ink('<path d="M72 40L96 138"/><path d="M104 184L105 186"/><path d="M160 34L146 138"/><path d="M142 184L142 186"/>','#ff3b5c',19))
add('낙서','하트 낙서',ink('<path d="M118 196C60 156 34 118 48 80C62 50 104 54 120 92C132 50 180 40 196 76C208 112 172 156 112 204"/>','#ff4f7b',10))
add('낙서','스프링',ink('<path d="M22 134C40 70 76 70 72 122C70 160 48 154 56 122C68 74 110 72 106 122C104 160 82 154 90 122C102 74 144 72 140 122C138 160 116 154 124 122C136 74 178 72 176 118C176 142 196 146 218 118"/>','#12a36d',9))
# 테이프
def tape(fill,pat,rot=-12):
    d='M14 92L22 100L14 108L22 116L14 124L22 132L14 140L22 148H218L226 140L218 132L226 124L218 116L226 108L218 100L226 92Z'
    return svg(pat,f'<g transform="rotate({rot} 120 120)"><path d="{d}" fill="{fill}" filter="url(#s)"/><path d="{d}" fill="url(#p)"/></g>','0 60 240 120')
add('테이프','줄무늬',tape('#ffd9e2','<pattern id="p" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="11" height="22" fill="#ff7f9d"/></pattern>'))
add('테이프','물방울',tape('#bfe7ff','<pattern id="p" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="5" fill="#fff"/><circle cx="20" cy="20" r="5" fill="#fff"/></pattern>',9))
add('테이프','체크',tape('#fff3cd','<pattern id="p" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="11" height="22" fill="#f4a21a" opacity=".5"/><rect width="22" height="11" fill="#f4a21a" opacity=".5"/></pattern>',-6))
add('테이프','크라프트',tape('#d9b98c','<pattern id="p" width="60" height="7" patternUnits="userSpaceOnUse"><rect width="60" height="1.2" fill="#a37e4d" opacity=".35"/></pattern>',12))
RB=lambda f,d:svg('',die('M120 112C96 60 26 52 30 104C32 152 92 156 120 124C148 156 208 152 210 104C214 52 144 60 120 112ZM112 124L74 212L104 198L120 140L136 198L166 212L128 124Z',f'<path d="M112 122L74 212L104 198L122 138Z" fill="{d}"/><path d="M128 122L166 212L136 198L118 138Z" fill="{d}"/><path d="M120 116C96 60 26 52 30 104C32 152 92 156 120 124Z" fill="{f}"/><path d="M120 116C144 60 214 52 210 104C208 152 148 156 120 124Z" fill="{f}"/><path d="M54 92Q80 96 108 114M186 92Q160 96 132 114" stroke="{d}" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="103" y="98" width="34" height="36" rx="13" fill="{d}"/>',16))
add('테이프','분홍 리본',RB('#ff9fc0','#ea5c8c'))
add('테이프','파란 리본',RB('#8fb6ff','#3767e0'))
out='/* 구조픽 ME 스티커 '+str(len(S))+'종. 직접 그린 벡터이며 한글은 Noto Sans CJK KR(OFL 1.1) 외곽선이다. 고칠 때는 design 원본을 다시 뽑는다. */\nwindow.GP_ME_STICKERS='+json.dumps(S,ensure_ascii=False,separators=(',',':'))+'\n'
open('/home/claude/gujopick/me-stickers.js','w').write(out);print(len(S),len(out))
