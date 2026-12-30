// 견본 상품 화면에 채워 보이는 글과 후기. 실제로 게시한 홈페이지에는 쓰지 않는다. 후기는 화면에서 예시라고 밝힌다.
import {values} from '../studio/site/orig-render.mjs'
import {original} from '../studio/site/originals.mjs'
import {POLICY} from './reviews.mjs'
const H=v=>({t:'h',v}),P=v=>({t:'p',v}),I=v=>({t:'i',v})
const last=s=>{const c=String(s).charCodeAt(String(s).length-1)-44032;return c>=0&&c<11172&&c%28>0},eun=s=>s+(last(s)?'은':'는')
const wear=x=>({blocks:[H(x.n),P((x.d||'').replace(/([^.])$/,'$1.')),...(x.pics[1]?[I(x.pics[1])]:x.k?[I(x.k)]:[]),H('입었을 때'),P('어깨와 품을 넉넉하게 잡아 안에 얇은 옷을 겹쳐 입어도 답답하지 않습니다. 평소 입는 치수 그대로 고르면 됩니다.'),...(x.pics[2]?[I(x.pics[2])]:[]),...(x.pics[3]?[I(x.pics[3])]:[]),H('오래 입으려면'),P(x.m||'찬물에 뒤집어 빨고 눕혀 말려 주세요. 건조기는 옷이 줄어들 수 있습니다.')],info:[...(x.m?[['소재',x.m.split('.')[0]]]:[]),['제조국','대한민국 (예시)'],['제조 연월','2026년 11월 (예시)'],['세탁 방법','찬물에 뒤집어 단독 세탁'],['품질 보증','소비자분쟁해결기준에 따름'],['상담 전화','0000-0000 (예시)']]})
const food=x=>({blocks:[H(x.d||x.n),...(x.k?[I(x.k)]:[]),H('이렇게 만들어요'),P(eun(x.n)+' 아침에 들어온 재료로 그날 만들어 바로 식혀 담습니다. 만든 날짜는 통마다 적어 둡니다.'),H('드시는 방법'),P('받으면 냉장고에 넣어 주세요. 먹을 만큼 덜어 중간 불에서 5분 정도 데우면 됩니다. 전자레인지는 뚜껑을 살짝 열고 3분입니다.'),H('보내는 방법'),P('얼음팩과 함께 보냉 상자에 담아 보냅니다. 새벽에 문 앞에 두고 문자를 드립니다.')],info:[['내용량',(x.d||'').split(',')[0]||'1팩'],['소비 기한','받은 날부터 3일 (예시)'],['보관 방법','냉장 0~10도'],['원산지','상세 표기 참고 (예시)'],['만든 곳','오늘 부엌 (예시)'],['상담 전화','0000-0000 (예시)']]})
const gift=x=>({blocks:[H(x.d||x.n),...(x.k?[I(x.k)]:[]),H('새기는 방법'),P('적어 주신 글자를 시안으로 만들어 문자로 보내 드립니다. 확인하신 뒤에 새기기 때문에 잘못 새길 걱정이 없습니다.'),H('받기까지'),P('시안을 확인한 날부터 사흘 안에 보냅니다. 선물이라면 남길 말에 적어 주세요. 가격표를 빼고 포장합니다.')],info:[['재질',(x.d||'').split(',')[0]||''],['제조국','대한민국 (예시)'],['교환과 반품','글자를 새긴 뒤에는 바꾸거나 돌려받을 수 없습니다.'],['상담 전화','0000-0000 (예시)']]})
const flower=x=>({blocks:[H(x.d||x.n),...(x.k?[I(x.k)]:[]),H('꽃을 고르는 날'),P('받는 날 아침 시장에서 고른 꽃으로 묶습니다. 계절에 따라 비슷한 색과 크기의 꽃으로 바뀔 수 있습니다.'),H('오래 보려면'),P('줄기 끝을 비스듬히 자르고 찬물에 꽂아 주세요. 물은 매일 갈아 주면 일주일쯤 봅니다.')],info:[['크기','폭 30cm 안팎 (예시)'],['받는 방법','가게에서 받기, 배달'],['상담 전화','0000-0000 (예시)']]})
const lesson=x=>({blocks:[H(x.n),...(x.d?[P(x.d)]:[]),P('결제하면 담당 선생님이 하루 안에 전화로 첫 수업 날짜를 잡아 드립니다.')],info:[['교재비','수강료에 들어 있습니다 (예시)']]})
const visit=x=>({blocks:[H(x.n),...(x.d?[P(x.d)]:[]),P('오실 날짜와 시간을 고르고 결제하면 예약이 접수됩니다. 매장에서 확인하면 문자를 보내 드립니다.')],info:[]})
const DAY=86400000,at=n=>new Date(Date.now()-n*DAY).toISOString()
const SAY={
 wear:[[5,'김*정','키 164에 M 입었어요. 품이 여유 있어서 안에 티 하나 더 입어도 괜찮아요. 색도 사진이랑 거의 같습니다.','M',3],[5,'이*수','두 번째 사는 거예요. 빨아도 늘어나지 않아서 다른 색으로 하나 더 샀습니다.','',9],[4,'박*현','핏은 마음에 드는데 생각보다 조금 길어서 접어 입고 있어요. 배송은 하루 만에 왔습니다.','',16]],
 food:[[5,'최*영','혼자 두 끼 먹었어요. 간이 세지 않아서 아이랑 같이 먹기 좋았습니다.','',2],[5,'정*민','퇴근하고 데우기만 하면 돼서 이번 주에 세 번 시켰어요. 얼음팩도 그대로 있었습니다.','',7],[4,'한*우','맛은 좋은데 양이 조금만 더 많으면 좋겠어요.','',12]],
 gift:[[5,'윤*라','아버지 생신에 드렸는데 글씨가 깊고 또렷해서 정말 좋아하셨어요. 시안도 바로 보내 주셨습니다.','',4],[5,'강*호','포장까지 깔끔해서 그대로 선물했습니다. 주문하고 나흘 만에 받았어요.','',11],[4,'조*진','가죽 색이 화면보다 살짝 진해요. 쓰다 보니 더 마음에 듭니다.','',20]],
 flower:[[5,'임*아','졸업식에 들고 갔는데 다들 어디서 샀냐고 물어봤어요. 사진보다 풍성합니다.','',5],[5,'오*석','예약한 시간에 맞춰 준비해 주셔서 기다리지 않고 받았어요.','',13]]
}
const KIND=id=>['table','grocer'].includes(id)?'food':id==='engrave'?'gift':id==='flower'?'flower':'wear'
const MAKE={food,wear,gift,flower},rows=(id,k)=>{const t=original(id);return values(t,{kind:'orig',tpl:{id},info:{},t:{},n:{},l:{},hide:[]}).rows(k)}
const more=L=>L.map((x,i)=>({id:'g'+i,d:'',pics:[],opts:[],...x}))
const PAY={ // 금액을 결제하지 않던 디자인에 붙여 보이는 예약금, 수강료, 이용권
 tutor:()=>['class',rows('tutor','GRADE').map(x=>({n:x.n+' 한 달 (여덟 번)',p:x.p*8,d:'한 번에 한 시간, 일주일에 두 번'}))],
 chalk:()=>['class',rows('chalk','CLASS').map(x=>({n:x.n,p:x.p,d:[x.t,x.s].filter(Boolean).join(', '),cat:x.g}))],
 line:()=>['class',rows('line','CLASS').map(x=>({n:x.n+' 한 달',p:x.p,d:x.d}))],
 spine:()=>['pass',rows('spine','CLASS').map(x=>({n:x.n,p:x.p,d:x.d}))],
 tone:()=>['deposit',[{n:'예약금',p:10000,d:'시술 금액에서 뺍니다'},...rows('tone','MENU').map(x=>({n:x.n,p:x.p,d:x.d}))]],
 tint:()=>['deposit',[{n:'예약금',p:10000,d:'시술 금액에서 뺍니다'}]],
 drop:()=>['deposit',[{n:'예약금',p:20000,d:'관리 금액에서 뺍니다'},...rows('drop','CARE').map(x=>({n:x.n,p:x.p,d:x.d}))]],
 candle:()=>['deposit',[{n:'예약금',p:20000,d:'관리 금액에서 뺍니다'}]]}
const LABEL={deposit:'예약금 결제',class:'수강료 결제',pass:'이용권 결제'}
export const DEMO={}
for(const id of ['table','grocer','closet','scene','fashion','wear-hood','wear-knit','wear-tailor','wear-used','wear-denim','engrave','flower'])DEMO[id]={item:MAKE[KIND(id)]}
for(const id of Object.keys(PAY))Object.defineProperty(DEMO,id,{enumerable:true,get(){const [k,L]=PAY[id]();return {item:k==='deposit'?visit:lesson,mall:{sell:{on:true,k,label:LABEL[k]},more:more(L)},perk:{},quiet:true}}})
export const sellDemo=id=>{const m=DEMO[id]?.mall;return m?{on:true,k:m.sell.k,label:m.sell.label,n:m.more.length}:null}
export function demoReviews(id){
 if(DEMO[id]?.quiet||!DEMO[id])return {stats:{},page:()=>null}
 const L=SAY[KIND(id)],b=[0,0,0,0,0];for(const x of L)b[x[0]-1]++;const s=L.reduce((n,x)=>n+x[0],0)
 return {stats:new Proxy({},{get:()=>({c:L.length,s,b})}),page:()=>({demo:1,c:L.length,s,b,photos:[],more:false,policy:POLICY,rows:L.map(([star,who,text,opt,d],i)=>({id:'R'+i,who,star,text,opt,at:at(d),pics:[],...(i===0?{reply:{t:'자세히 남겨 주셔서 감사합니다. 다음에도 꼼꼼히 챙겨 보내겠습니다.',at:at(d-1)}}:{})}))})}
}
