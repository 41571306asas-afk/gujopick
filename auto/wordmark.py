"""상호를 외곽선이 겹치지 않는 벡터 워드마크로 만든다: 앞부분은 채움, 뒷부분은 외곽선 (원본의 Noctis GT 처리와 같은 방식)"""
import sys,json
from fontTools.ttLib import TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
def make(solid,line,font='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc',track=-34):
    f=next(x for x in TTCollection(font).fonts if 'KR' in x['name'].getDebugName(1) and 'Mono' not in x['name'].getDebugName(1));gs=f.getGlyphSet();cm=f.getBestCmap();x=0;P=['','']
    for i,part in enumerate((solid,line)):
        for ch in part:
            g=cm[ord(ch)];p=SVGPathPen(gs,lambda v:str(round(v)));gs[g].draw(TransformPen(p,(1,0,0,-1,x,850)));P[i]+=p.getCommands();x+=f['hmtx'][g][0]+track
    return f'<svg class="wm" viewBox="0 0 {x-track} 930" role="img" aria-label="{solid+line}"><path d="{P[0]}" fill="currentColor"/><path class="wl" d="{P[1]}"/></svg>'
if __name__=='__main__': print(make(sys.argv[1],sys.argv[2]))
