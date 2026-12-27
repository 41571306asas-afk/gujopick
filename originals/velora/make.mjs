// 벨로라(슈퍼카) 견본 두 벌. 자동차는 원본 그대로, 전자제품은 '구조픽 슈퍼카 홈페이지 자동 제작'에서 정한 방식대로
// 원본 코드에 글자 96곳, 필름 3편, 사진 6곳, 3D 한 곳만 바꿔 넣는다. 필름은 업종마다 한 벌을 함께 쓰고, 제품 사진만 고객이 바꾼다.
import fs from 'node:fs'
import path from 'node:path'
const DIR=path.dirname(new URL(import.meta.url).pathname),read=f=>fs.readFileSync(path.join(DIR,f),'utf8'),json=f=>JSON.parse(read(f)),LIB='/originals/velora/'
const once=(html,a,b,why)=>{const n=html.split(a).length-1;if(n!==1)throw Error(`벨로라 ${why}: 원본에서 ${n}번 나옴`);return html.replace(a,()=>b)}
// 두 벌이 함께 쓰는 손질: 신청 내용을 복사시키는 대신 문의 창으로 보낸다. 모델 수는 실제 개수로 센다.
function common(h){
 h=once(h,'<script src="assets/three.min.js"></script>','<script src="'+LIB+'three.min.js"></script>','three')
 h=once(h,'<b id="modelIdx">01</b> / 03</p>','<b id="modelIdx">01</b> / <span id="modelAll">03</span></p>','모델 수')
 h=once(h,'  var form = $("applyForm")','  var allModels = document.querySelectorAll("#modelsTrack article").length;\n  $("modelAll").textContent = ("0" + allModels).slice(-2);\n  var form = $("applyForm")','모델 수 계산')
 // 처음 화면의 색(제품) 이름과 장면 이름도 고객이 고친 값에서 읽는다.
 h=once(h,'  /* studio view buttons scroll','  $("colorName").textContent = COLORS[0].name;\n  $("colorNote").textContent = COLORS[0].note + (COLORS[0].extra ? " · +" + won(COLORS[0].extra) : "");\n  $("colorPrice").textContent = COLORS[0].model || won(BASE_PRICE + COLORS[0].extra);\n\n  /* studio view buttons scroll','처음 색 이름')
 h=once(h,'sceneName = $("sceneName");','sceneName = $("sceneName"), firstScene = sceneName.textContent;','첫 장면 이름')
 h=h.replace(/sceneName\.textContent = scene2 \? "([^"]+)" : "[^"]+";/,(_,b)=>'sceneName.textContent = scene2 ? $gp.t("scene2","'+b+'") : firstScene;');if(!h.includes('"scene2"'))throw Error('벨로라 장면 이름: 원본 코드가 바뀜')
 // 견본 단추의 모델 이름을 고객이 바꾸거나 모델을 더해도 신청서의 선택 칸이 따라가게 한다.
 h=once(h,'      fModel.value = btn.getAttribute("data-model");','      var card = btn.closest("article"), title = card && card.querySelector("h3") ? card.querySelector("h3").textContent.trim() : btn.getAttribute("data-model");\n      var hit = Array.prototype.find.call(fModel.options, function(o){ return o.textContent.toLowerCase().indexOf(title.toLowerCase()) > -1; });\n      if(!hit){ hit = document.createElement("option"); hit.textContent = hit.value = title; fModel.appendChild(hit); }\n      hit.selected = true;','고른 모델 연결')
 h=once(h,'var model = fModel.value;','var model = fModel.selectedOptions[0] ? fModel.selectedOptions[0].textContent : "";','고른 모델')
 h=once(h,'var time = $("fTime").value;','var time = $("fTime").selectedOptions[0] ? $("fTime").selectedOptions[0].textContent : "";','고른 시간')
 h=once(h,'    result.classList.add("show");\n','    result.classList.add("show");\n    window.$gp.ask(lastSummary);\n','문의 연결')
 return h
}
export function car(){let h=common(read('source.html'));h=h.replace(/VELORA와 NOCTIS GT[^<]*?판매 차량이 아닙니다\. /,'');h=once(h,'<script src="assets/meshopt-decoder.js"></script>','<script src="'+LIB+'meshopt-decoder.js"></script>','meshopt');for(const [a,b] of Object.entries(json('assets.json')))h=h.split(a).join(b);return once(h,'model === "NOCTIS GT" ? selectedColor.name + " (" + selectedColor.note + ")" : "쇼룸 기본 컬러"','selectedColor.name + " (" + selectedColor.note + ")"','고른 색')}
export function device(){
 const c=json('device.json'),slots=json('slots.json'),m=c.media;let h=read('source.html')
 const swap=(a,b,w)=>{h=once(h,a,b,w)},block=(a,b,to,w)=>{const i=h.indexOf(a),j=h.indexOf(b,i);if(i<0||j<0)throw Error('벨로라 '+w+': 원본 코드가 바뀜');h=h.slice(0,i)+to+h.slice(j)}
 for(const [k,from] of Object.entries(slots)){if(c.text[k]===undefined)throw Error('빠진 글자 자리 '+k);swap(from,c.text[k],k)}
 swap('srcset="assets/city-poster-portrait.jpg" /><img data-pan class="pos-intro" src="assets/city-night.webp"',`srcset="${m.introTall}" /><img data-pan class="pos-intro" src="${m.intro}"`,'첫 사진')
 swap('class="pos-aurelion" src="assets/showroom.webp"',`class="pos-aurelion" src="${m.panels[0]}"`,'사진 1')
 swap('srcset="assets/hero-poster-portrait.jpg" /><img data-pan class="pos-noctis" src="assets/noctis-orange.webp"',`srcset="${m.panels[1]}" /><img data-pan class="pos-noctis" src="${m.panels[1]}"`,'사진 2')
 swap('class="pos-kairos" src="assets/showroom.webp"',`class="pos-kairos" src="${m.panels[2]}"`,'사진 3')
 swap('id="showroomImg" src="assets/showroom.webp"',`id="showroomImg" src="${m.showroom}"`,'매장 사진');swap('<img src="assets/noctis-orange.webp"',`<img src="${m.studio}"`,'3D 대기 사진')
 for(const [a,b] of Object.entries({'city-landscape.mp4':'film1','city-portrait.mp4':'film1p','hero-landscape.mp4':'film2','hero-portrait.mp4':'film2p','cockpit-drive.mp4':'film3','cockpit-portrait.mp4':'film3p','city-poster.jpg':'poster1','city-poster-portrait.jpg':'poster1p','hero-poster.jpg':'poster2','hero-poster-portrait.jpg':'poster2p','cockpit-poster.jpg':'poster3','cockpit-poster-portrait.jpg':'poster3p'}))h=h.replaceAll('assets/'+a,m[b])
 block('  var COLORS = [','  var selectedColor = COLORS[0];','  var ITEMS = '+JSON.stringify(c.products)+';\n  var COLORS = ITEMS.map(function(p){ return {name:p.name, note:p.note, hex:p.body, model:p.model, thumb:p.thumb}; });\n','제품 목록')
 swap('b.style.setProperty("--c", c.hex);','b.style.setProperty("--c", "url(" + c.thumb + ") center/cover");','제품 단추')
 swap('$("colorNote").textContent = c.note + (c.extra ? " · +" + won(c.extra) : "");\n      $("colorPrice").textContent = won(BASE_PRICE + c.extra);','$("colorNote").textContent = c.note;\n      $("colorPrice").textContent = c.model;\n      window.__velora.productIndex = i;','제품 이름')
 swap('  window.__velora = {\n','  window.__velora = {\n    productIndex: 0, products: ITEMS,\n','제품 데이터')
 block('  /* ===== Lamborghini Hurac','  /* soft contact shadow under the car */',read('product3d.js'),'3D')
 swap('    var paintDirty = false;\n','    var paintDirty = product.tick(dt);\n','3D 갱신')
 block('  var KEYS = [','  function sampleKeys(p){','  var KEYS = '+JSON.stringify(c.camera)+';\n','카메라')
 swap('camera.aspect < .75 ? cam.ty + .2 : cam.ty','camera.aspect < .75 ? cam.ty + '+c.phoneLift+' : cam.ty','휴대폰 카메라')
 block('      cockpitScrub.onVel = function(vel){','      var cockpitLoaded = false;',`      var CHECKS = ${JSON.stringify(c.checks)};
      setCheck = function(p){
        var pct = Math.round(clamp(p,0,1) * 100);
        if(pct === lastKmh) return;
        lastKmh = pct;
        cockpitSpeed.textContent = String(pct);
        if(speedRing) speedRing.style.strokeDasharray = (245 * pct/100).toFixed(1) + " 327";
        var i = 0; while(i < CHECKS.length-1 && pct >= CHECKS[i+1][0]) i++;
        if(gearEl) gearEl.textContent = String(i+1);
        if(modeEl) modeEl.textContent = CHECKS[i][1];
      };
      setCheck(0);
`,'검수 진행률')
 swap('  function renderCockpit(p){\n','  var setCheck = null;\n  function renderCockpit(p){\n    if(setCheck) setCheck(p);\n','검수 연결')
 swap('<script src="assets/meshopt-decoder.js"></script>\n','','meshopt')
 return common(h)
}
export const DEVICE_CSS='.logo,.foot-logo,.hero-model{font-family:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;letter-spacing:0}.hero-model{word-break:keep-all}.panel-name{word-break:keep-all}.color-price{font-size:15px;letter-spacing:.02em}.panel img.pos-aurelion,.panel img.pos-noctis,.panel img.pos-kairos{object-position:50% 22%}.studio-sticky::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(90deg,rgba(8,9,11,.78),rgba(8,9,11,.30) 30%,transparent 46%)}@media (max-width:760px){.studio-sticky::after{background:linear-gradient(180deg,rgba(8,9,11,.70),transparent 46%)}}@media (min-width:761px){.spec-rows{max-width:min(640px,35vw)}.hero-phase{left:calc(var(--pad) + 2.9vw)}.cockpit-ui{left:3.3vw}}@media (max-width:760px){.hero-phase{left:calc(var(--pad) + 12px);right:calc(var(--pad) + 12px)}.cockpit-ui{padding-left:calc(var(--pad) + 16px);padding-right:calc(var(--pad) + 16px)}}#phase1 .label,#phase2 .label,.cockpit-ui .label{color:#e6e3db;text-shadow:0 1px 2px rgba(0,0,0,.9),0 0 14px rgba(0,0,0,.85)}.hero-lede{text-shadow:0 1px 2px rgba(0,0,0,.7),0 0 18px rgba(0,0,0,.7)}#phase1::before{content:"";position:absolute;z-index:-1;left:-90px;top:-90px;bottom:-120px;width:min(860px,120vw);pointer-events:none;background:radial-gradient(closest-side,rgba(4,5,7,.62),rgba(4,5,7,.36) 55%,transparent)}.cockpit-speed::before{content:"";position:absolute;z-index:-1;inset:-34px -40px -46px -34px;background:radial-gradient(closest-side,rgba(4,5,7,.72),rgba(4,5,7,.5) 60%,transparent)}.swatch{width:46px;height:46px}.swatch::after{box-shadow:none}.hero-lede,.manifesto-text,.cockpit-ui p,.info-row p,.apply-desc,.anno p,.panel-sub{word-break:keep-all}'
