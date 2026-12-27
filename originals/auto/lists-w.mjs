// 의류 쇼핑몰 견본 6종. 진열, 담기, 문의서는 그대로 쓰고 옷에만 맞는 칸(치수, 배송비, 남은 수량)은 감춘다.
const native={packs:['fashion']},shop={'STORE.notice':['=',[{0:'{band}'},{0:'{f1} · {f2}'}]],'STORE.cats':['groups',{0:'{t}'}],'STORE.items':['items',{n:'{t}',p:'{won}',c:'{g}',v:[{0:'{g}',1:'{accent}',2:'@item'}],z:'one',d:'{d}',m:'{trust}',s:'0',t:'',o:''}]}
const css='#sh-gd dl>div:nth-child(2),.sh-sm .sh-ba,.sh-sm p:not(.t),.sh-sm small,.sh-dt details:last-child{display:none!important}#hero{overflow-x:clip}'
const W=(l,o={})=>({native,...o,l:{...shop,...l},n:{'STORE.free':0,...o.n},css:css+(o.css||'')})
export default {
 fashion:W({T:['items',{0:'{t}',1:'{won}',2:'{g}',$pic:'@item'}],B:['opts',{0:'{t}',1:'{won}',2:'추가',$pic:'@gallery'}]},{css:'#siz{display:none!important}.row img{border-radius:18px;object-fit:cover!important}'}),
 'wear-denim':W({HB:['=',[{0:'천천히'},{0:'보통'},{0:'빠르게'}]],CT:['items',{0:'{t}',1:'{d}',2:'{w}'},3],TX:['flow',{1:'{t}',2:'{d}'}],G1:['=',[{c0:'@hero',c1:'@process',c2:'@store'},{c0:'@gallery',c1:'@gallery',c2:'@gallery'}]],G2:['feats',{c0:'{t}',c1:'{d}'}]},{css:'#yr,#sz{display:none!important}#say{padding:14px 20px!important;background:#ffffffe6;color:#15171a}'}),
 'wear-hood':W({C:['points',{0:'{t}',1:'{accent}'}],G1:['=',[{c0:'@hero'},{c0:'@process'},{c0:'@store'}]],G2:['feats',{c0:'@gallery',c1:'{t}',c2:'{label}'}]},{n:{'STORE.hero.p':'{won1}',left:0,total:1},css:'#tm,#stock,section[data-gps="6"],#sz,#cs,header a[href="#stock"]{display:none!important}#shut .big{font-size:min(43vw,38svh,calc(88vw / var(--gp-n,2)))!important;line-height:1.05!important;white-space:nowrap}'}),
 'wear-knit':W({S0:['=',[{5:[{0:'{s1}',1:'{sd1}'},{0:'{s2}',1:'{sd2}'},{0:'{s3}',1:'{sd3}'}]},{5:[{0:'{s1}',1:'{sd1}'},{0:'{s2}',1:'{sd2}'},{0:'{s3}',1:'{sd3}'}]},{5:[{0:'{s1}',1:'{sd1}'},{0:'{s2}',1:'{sd2}'},{0:'{s3}',1:'{sd3}'}]}]],G1:['feats',{c0:'{t}',c1:'{d}'}]}),
 'wear-tailor':W({G1:['steps',{c0:'{n}. {t}',c1:'{d}'},3]},{n:{'STORE.hero.p':'{won1}'},css:'#lo,#ln,#sc,#cm,#ui label{display:none!important}#fg{inset:0!important;translate:none!important;width:100%!important;height:100%!important;aspect-ratio:auto!important}#fg #tp{height:100%;object-fit:cover}'}),
 'wear-used':W({}),
}
