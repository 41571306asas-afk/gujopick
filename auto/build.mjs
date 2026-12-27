// 원본 견본 + 고객 데이터 -> 고객 홈페이지. 외부 패키지와 유료 API를 쓰지 않는다.
// node build.mjs clients/it49.json <출력 폴더> [index-*.js 경로]
import fs from 'node:fs'
import path from 'node:path'
const [,,clientFile,out,bundle]=process.argv,here=path.dirname(new URL(import.meta.url).pathname)
const client=JSON.parse(fs.readFileSync(clientFile)),slots=JSON.parse(fs.readFileSync(here+'/supercar.slots.json'))
const src=fs.readFileSync(bundle,'utf8')
function literal(name){const at=src.indexOf(`var ${name}=`)+name.length+5,q=src[at];let j=at+1;for(;src[j]!==q;j++)if(src[j]==='\\')j++;return (0,eval)(src.slice(at,j+1))}
const original=literal('Hg');let html=original,kept=original.length
function swap(from,to,why){const n=html.split(from).length-1;if(n!==1)throw Error(`${why}: 원본에서 ${n}번 나옴`);kept-=from.length;html=html.replace(from,()=>to)}
function block(a,b,to,why){const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error(why+': 원본 코드가 바뀜');kept-=j-i;html=html.slice(0,i)+to+html.slice(j)}
const fill=s=>s.replace(/\{\{(\w+)(?:\.(\w+))?\}\}/g,(_,a,b)=>a==='wordmark'?client.wordmark:client.products[+a.slice(1)][b])
// 1. 글자 자리 96곳: 같은 자리에 같은 태그로 넣는다. 빠진 자리가 있으면 만들지 않는다.
for(const [k,from] of Object.entries(slots)){if(client.text[k]===undefined)throw Error('빠진 글자 자리 '+k);swap(from,fill(client.text[k]),k)}
// 2. 필름과 사진: 원본의 파일 이름만 바꾼다. 스크롤 재생 코드는 원본 그대로다.
const m=client.media
swap('srcset="assets/city-poster-portrait.jpg" /><img data-pan class="pos-intro" src="assets/city-night.webp"',`srcset="${m.introTall}" /><img data-pan class="pos-intro" src="${m.intro}"`,'intro')
swap('class="pos-aurelion" src="assets/showroom.webp"',`class="pos-aurelion" src="${m.panels[0]}"`,'panel1')
swap('srcset="assets/hero-poster-portrait.jpg" /><img data-pan class="pos-noctis" src="assets/noctis-orange.webp"',`srcset="${m.panels[1]}" /><img data-pan class="pos-noctis" src="${m.panels[1]}"`,'panel2')
swap('class="pos-kairos" src="assets/showroom.webp"',`class="pos-kairos" src="${m.panels[2]}"`,'panel3')
swap('id="showroomImg" src="assets/showroom.webp"',`id="showroomImg" src="${m.showroom}"`,'showroom')
swap('<img src="assets/noctis-orange.webp"',`<img src="${m.studio}"`,'studio')
for(const [a,b] of Object.entries({'city-landscape.mp4':'film1','city-portrait.mp4':'film1p','hero-landscape.mp4':'film2','hero-portrait.mp4':'film2p','cockpit-drive.mp4':'film3','cockpit-portrait.mp4':'film3p','city-poster.jpg':'poster1','city-poster-portrait.jpg':'poster1p','hero-poster.jpg':'poster2','hero-poster-portrait.jpg':'poster2p','cockpit-poster.jpg':'poster3','cockpit-poster-portrait.jpg':'poster3p'})){kept-=(html.split('assets/'+a).length-1)*(a.length+7);html=html.replaceAll('assets/'+a,m[b])}
// 3. 색상 선택 -> 제품 선택, 속도계 -> 검수 진행률, 자동차 GLB -> 실물 사진 3D
block('  var COLORS = [','  var selectedColor = COLORS[0];','  var COLORS = '+JSON.stringify(client.products.map(p=>({name:p.name,note:p.note,hex:p.body,model:p.model,thumb:p.thumb})))+';\n','제품 목록')
swap('b.style.setProperty("--c", c.hex);','b.style.setProperty("--c", "url(" + c.thumb + ") center/cover");','제품 단추')
swap('$("colorNote").textContent = c.note + (c.extra ? " · +" + won(c.extra) : "");\n      $("colorPrice").textContent = won(BASE_PRICE + c.extra);','$("colorNote").textContent = c.note;\n      $("colorPrice").textContent = c.model;\n      window.__velora.productIndex = i;','제품 이름')
swap('  window.__velora = {\n','  window.__velora = {\n    productIndex: 0, products: '+JSON.stringify(client.products.map(({thumb,note,model,...p})=>p))+',\n','제품 데이터')
block('  /* ===== Lamborghini Hurac','  /* soft contact shadow under the car */',fs.readFileSync(here+'/product3d.js','utf8'),'3D')
swap('    var paintDirty = false;\n','    var paintDirty = product.tick(dt);\n','3D 갱신')
block('  var KEYS = [','  function sampleKeys(p){','  var KEYS = '+JSON.stringify(client.camera)+';\n','카메라 위치')
swap('camera.aspect < .75 ? cam.ty + .2 : cam.ty','camera.aspect < .75 ? cam.ty + '+client.phoneLift+' : cam.ty','휴대폰 카메라')
block('      cockpitScrub.onVel = function(vel){','      var cockpitLoaded = false;',`      setCheck = function(p){
        var pct = Math.round(clamp(p,0,1) * 100), S = ${JSON.stringify(client.checks)};
        if(pct === lastKmh) return;
        lastKmh = pct;
        cockpitSpeed.textContent = String(pct);
        if(speedRing) speedRing.style.strokeDasharray = (245 * pct/100).toFixed(1) + " 327";
        var i = 0; while(i < S.length-1 && pct >= S[i+1][0]) i++;
        if(gearEl) gearEl.textContent = String(i+1);
        if(modeEl) modeEl.textContent = S[i][1];
      };
      setCheck(0);
`,'검수 진행률')
swap('  function renderCockpit(p){\n','  var setCheck = null;\n  function renderCockpit(p){\n    if(setCheck) setCheck(p);\n','검수 연결')
// 4. 라이브러리와 글꼴 주소, 한글 상호 보정 몇 줄
swap('<script src="assets/three.min.js"></script>','<script src="three.min.js"></script>','three');swap('<script src="assets/meshopt-decoder.js"></script>\n','','meshopt')
swap('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/','https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/','글꼴')
swap('</style>\n</head>',`
  /* ---------- 고객 브랜드 보정 ---------- */
  :root{--accent:${client.accent};}
  .logo,.foot-logo{font-family:"Pretendard Variable",Pretendard,sans-serif; letter-spacing:.02em;}
  .wm{display:block; height:1em; width:auto; overflow:visible;} .wm .wl{fill:none; stroke:currentColor; stroke-width:13; stroke-linejoin:round;}
  .hero-model{letter-spacing:0;} .panel-name{word-break:keep-all;}
  .color-price{font-size:15px; letter-spacing:.02em;}
  .panel img.pos-aurelion,.panel img.pos-noctis,.panel img.pos-kairos{object-position:50% 22%;}
  .studio-sticky::after{content:""; position:absolute; inset:0; z-index:3; pointer-events:none; background:linear-gradient(90deg,rgba(8,9,11,.78),rgba(8,9,11,.30) 30%,transparent 46%);}
  @media (max-width:760px){ .studio-sticky::after{background:linear-gradient(180deg,rgba(8,9,11,.70),transparent 46%);} }
  /* 원근 이동 때문에 넓은 화면에서 글자가 왼쪽 끝에 붙는 것을 로고 줄에 맞춘다 */
  @media (min-width:761px){ .spec-rows{max-width:min(640px,35vw);} .hero-phase{left:calc(var(--pad) + 2.9vw);} .cockpit-ui{left:3.3vw;} }
  @media (max-width:760px){ .hero-phase{left:calc(var(--pad) + 12px); right:calc(var(--pad) + 12px);} .cockpit-ui{padding-left:calc(var(--pad) + 16px); padding-right:calc(var(--pad) + 16px);} }
  #phase1 .label,#phase2 .label,.cockpit-ui .label{color:#e6e3db; text-shadow:0 1px 2px rgba(0,0,0,.9),0 0 14px rgba(0,0,0,.85);}
  .hero-lede{text-shadow:0 1px 2px rgba(0,0,0,.7),0 0 18px rgba(0,0,0,.7);}
  #phase1::before{content:""; position:absolute; z-index:-1; left:-90px; top:-90px; bottom:-120px; width:min(860px,120vw); pointer-events:none; background:radial-gradient(closest-side,rgba(4,5,7,.62),rgba(4,5,7,.36) 55%,transparent);}
  .cockpit-speed::before{content:""; position:absolute; z-index:-1; inset:-34px -40px -46px -34px; background:radial-gradient(closest-side,rgba(4,5,7,.72),rgba(4,5,7,.5) 60%,transparent);}
  .swatch{width:46px; height:46px;} .swatch::after{box-shadow:none;}
  .hero-lede,.manifesto-text,.cockpit-ui p,.info-row p,.apply-desc,.anno p,.panel-sub{word-break:keep-all;}
</style>
</head>`,'보정')
if(client.head)swap('<title>',client.head+'\n<title>','head')
// 5. 원본 업종의 말이 화면 글자에 남아 있으면 실패시킨다.
const seen=html.slice(html.indexOf('<body>')).replace(/<script[\s\S]*?<\/script>/g,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,' ')
const left=seen.match(/velora|noctis|aurelion|kairos|시승|우라칸|슈퍼카|쇼룸|V12|인스트럭터|머신/gi);if(left)throw Error('원본 문구가 남음: '+left)
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/index.html',html);fs.writeFileSync(out+'/three.min.js',literal('gg'))
for(const f of fs.readdirSync(path.join(path.dirname(clientFile),client.id)))fs.copyFileSync(path.join(path.dirname(clientFile),client.id,f),out+'/'+f)
const css=a=>a.slice(a.indexOf('<style>')+7,a.indexOf('</style>'));if(!css(html).startsWith(css(original).trimEnd()))throw Error('원본 CSS가 바뀜')
console.log(JSON.stringify({slots:Object.keys(slots).length,originalKept:(kept/original.length*100).toFixed(1)+'%',css:'원본 100% 유지'}))
