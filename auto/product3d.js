  /* ===== 고객 제품 3D =====
     사진 한 장에서 편 화면면·키보드면(webp)을 실제 치수의 노트북 형상에 입힌다.
     원본의 조명, 바닥 반사, 회전대, 카메라 경로는 그대로 쓴다. */
  var paintTarget = new THREE.Color(startHex);
  V.setPaintTarget(paintTarget);
  var paintMats = [];
  var car = new THREE.Group();
  car.position.y = .045;
  scene.add(car);
  var reflGroup = new THREE.Group();
  reflGroup.scale.y = -1;
  scene.add(reflGroup);
  var glStatus = document.getElementById("glStatus");
  var maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  var texLoader = new THREE.TextureLoader();
  function tex(src){
    return new Promise(function(ok, no){
      texLoader.load(src, function(t){ t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; ok(t); }, undefined, no);
    });
  }
  /* 모서리가 둥근 판. 윗면·아랫면·옆면을 따로 돌려줘 재질을 나눠 입힌다 */
  function slab(w, d, y0, y1, rc, et, eb, inset){
    var S = 10, E = 4, dir = [], cen = [], i, j;
    [[w/2-rc,d-rc,0],[-w/2+rc,d-rc,1],[-w/2+rc,rc,2],[w/2-rc,rc,3]].forEach(function(c){
      for(i=0;i<=S;i++){ var a=(c[2]+i/S)*Math.PI/2; dir.push([Math.cos(a),Math.sin(a)]); cen.push(c); }
    });
    var prof = [], N = dir.length;
    for(i=0;i<=E;i++){ var q=Math.PI/2*(1-i/E); prof.push([et*(1-Math.cos(q)), y1-et*(1-Math.sin(q)), Math.cos(q), Math.sin(q)]); }
    for(i=0;i<=E;i++){ q=-Math.PI/2*i/E; prof.push([(inset||eb)*(1-Math.cos(q)), y0+eb*(1+Math.sin(q)), Math.cos(q), Math.sin(q)]); }
    var pos=[], nor=[], idx=[];
    prof.forEach(function(p){ for(j=0;j<N;j++){ var r=Math.max(0,rc-p[0]); pos.push(cen[j][0]+dir[j][0]*r, p[1], cen[j][1]+dir[j][1]*r); nor.push(dir[j][0]*p[2], p[3], dir[j][1]*p[2]); } });
    for(i=0;i<prof.length-1;i++) for(j=0;j<N;j++){ var k=(j+1)%N, a=i*N+j, b=i*N+k, c=a+N, e=b+N; idx.push(a,b,c,b,e,c); }
    function geo(P,Nn,I,U){ var g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); g.setAttribute("normal",new THREE.Float32BufferAttribute(Nn,3)); if(U) g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); return g; }
    function cap(row, up, flip){
      var P=[0,prof[row][1],d/2], Q=[0,up,0], U=[.5,.5], I=[];
      for(j=0;j<N;j++){ var x=pos[(row*N+j)*3], z=pos[(row*N+j)*3+2]; P.push(x,prof[row][1],z); Q.push(0,up,0); U.push(x/w+.5, flip ? z/d : 1-z/d); }
      for(j=0;j<N;j++) up>0 ? I.push(0,j+1<N?j+2:1,j+1) : I.push(0,j+1,j+1<N?j+2:1);
      return geo(P,Q,I,U);
    }
    return {top:cap(0,1,false), bottom:cap(prof.length-1,-1,true), side:geo(pos,nor,idx)};
  }
  function build(p, t, ghost){
    var K = 10.4, w=p.w*K, d=p.d*K, th=p.th*K, lt=p.lt*K, rc=p.rc*K, body=new THREE.Color(p.body), g=new THREE.Group();
    function mat(o){
      var m = new THREE.MeshPhysicalMaterial(o);
      if(ghost){ m.transparent=true; m.depthWrite=false; m.opacity=ghost; if(m.emissiveIntensity) m.emissiveIntensity*=1; }
      return m;
    }
    function add(geo, m, to){ var o=new THREE.Mesh(geo,m); o.castShadow=!ghost; o.receiveShadow=!ghost; if(ghost) o.renderOrder=1; to.add(o); return o; }
    var gap=.028*K/10.4, b=slab(w,d,gap,gap+th,rc,.012,th*.6,.07);
    var metal={color:body, metalness:.82, roughness:.3, envMapIntensity:1.15}, dark={color:0x0b0c0e, metalness:.2, roughness:.6};
    add(b.top, mat({map:t.deck, color:0xffffff, metalness:p.metal, roughness:p.rough, envMapIntensity:.95}), g);
    add(b.side, mat(metal), g); add(b.bottom, mat(dark), g);
    var sp=new THREE.Mesh(b.top, new THREE.MeshBasicMaterial({map:spill, color:new THREE.Color(p.glow), transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false}));
    sp.position.y=.003; sp.renderOrder=4; if(!ghost) g.add(sp);
    [-1,1].forEach(function(s){ [.13,.19].forEach(function(z){ var port=new THREE.Mesh(new THREE.BoxGeometry(.02,.034,.10), mat(dark)); port.position.set(s*(w/2-.004),gap+th*.55,z*d+.1); if(ghost) port.renderOrder=1; g.add(port); }); });
    var lid=new THREE.Group(); lid.position.set(0,gap+th+.004,.04); g.add(lid);
    var l=slab(w,d,0,lt,rc,.013,.008);
    add(l.side, mat(metal), lid);
    var shell=body.clone().lerp(new THREE.Color(0x7d8794), .45);
    add(l.top, mat({color:shell, metalness:.45, roughness:.36, envMapIntensity:1.5, emissive:shell.clone().lerp(new THREE.Color(0xbfd4e6), .35), emissiveMap:sheen, emissiveIntensity:.62}), lid);
    add(l.bottom, mat({map:t.lid, color:0x9a9a9a, metalness:0, roughness:.14, envMapIntensity:.7}), lid);
    var s=p.screen, sw=(s[2]-s[0])*w, sh=(s[3]-s[1])*d, sg=new THREE.PlaneGeometry(sw,sh), uv=sg.attributes.uv;
    for(var i=0;i<uv.count;i++) uv.setXY(i, s[0]+uv.getX(i)*(s[2]-s[0]), 1-s[3]+uv.getY(i)*(s[3]-s[1]));
    var scr=add(sg, mat({color:0x050608, emissive:0xffffff, emissiveMap:t.lid, emissiveIntensity:0, roughness:.13, metalness:0, envMapIntensity:.6}), lid);
    scr.castShadow=false; scr.rotation.x=Math.PI/2; scr.position.set(((s[0]+s[2])/2-.5)*w, -.004, (1-(s[1]+s[3])/2)*d);
    var hinge=new THREE.Mesh(new THREE.BoxGeometry(w*.72,lt*.9,.07), mat(metal)); hinge.position.set(0,lt*.3,0); if(ghost) hinge.renderOrder=1; lid.add(hinge);
    g.position.z=-d/2; var turn=new THREE.Group(); turn.rotation.y=Math.PI/2; turn.add(g);
    return {root:turn, lid:lid, scr:scr.material, spill:sp.material};
  }
  var PRODUCTS = V.products, cache = {}, live = null, shown = -1, want = 0, open = 0, power = 0, phase = "in";
  /* 화면 빛이 키보드에 번지는 느낌: 힌지 쪽이 밝은 그라데이션을 더한다 */
  var spill = (function(){
    var c = document.createElement("canvas"); c.width = 128; c.height = 128; var x = c.getContext("2d"), g = x.createRadialGradient(64,-14,4,64,-14,118);
    g.addColorStop(0,"#fff"); g.addColorStop(.45,"#5a5a5a"); g.addColorStop(1,"#000"); x.fillStyle = g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
  })();
  /* 상판은 사진이 없어 무늬 없는 금속으로 연출한다. 조명이 비스듬히 스치는 결만 넣는다 */
  var sheen = (function(){
    var c = document.createElement("canvas"); c.width = 512; c.height = 360; var x = c.getContext("2d"), g = x.createLinearGradient(0,360,512,0);
    [[0,.16],[.22,.10],[.40,.34],[.52,.92],[.57,.98],[.66,.42],[.82,.16],[1,.30]].forEach(function(s){ var v = Math.round(255*s[1]); g.addColorStop(s[0],"rgb("+v+","+v+","+v+")"); });
    x.fillStyle = g; x.fillRect(0,0,512,360);
    var r = 7; for(var i=0;i<360;i++){ r = (r*16807)%2147483647; x.fillStyle = "rgba("+(r&1?"255,255,255":"0,0,0")+","+(.012+(r%100)/3600)+")"; x.fillRect(0,i,512,1); }
    return new THREE.CanvasTexture(c);
  })();
  function fetchProduct(i){
    var p = PRODUCTS[i];
    if(!cache[i]) cache[i] = Promise.all([tex(p.deck), tex(p.lid)]).then(function(t){
      var set = {deck:t[0], lid:t[1]};
      return {p:p, a:build(p,set,0), b:build(p,set,.17)};
    });
    return cache[i];
  }
  function mount(i){
    return fetchProduct(i).then(function(m){
      if(live){ car.remove(live.a.root); reflGroup.remove(live.b.root); }
      live = m; shown = i; car.add(m.a.root); reflGroup.add(m.b.root);
      phase = "in"; requestFrame();
    });
  }
  var product = {
    choose:function(i){ if(i === want) return; want = i; phase = "out"; fetchProduct(i); requestFrame(); },
    /* 매 프레임: 뚜껑이 닫히고, 제품이 바뀌고, 다시 열린다 */
    tick:function(dt){
      if(!live) return false;
      var before = open;
      if(V.reduced){ if(shown !== want) mount(want); open = 1; power = 1; }
      else if(phase === "out"){ open = Math.max(0, open - dt/420); power = Math.max(0, power - dt/200); if(open === 0){ phase = "wait"; mount(want); } }
      else if(phase === "in"){ open = Math.min(1, open + dt/900); if(open > .35) power = Math.min(1, power + dt/500); }
      var e = open*open*(3-2*open), ang = -(3 + e*107) * Math.PI/180;
      [live.a, live.b].forEach(function(k,i){ k.lid.rotation.x = ang; k.scr.emissiveIntensity = power * (i ? 1.0 : live.p.bright); });
      live.a.spill.opacity = power * e * live.p.glowPower;
      return before !== open || power < 1 || phase !== "in";
    }
  };
  window.addEventListener("velora:paint", function(){ product.choose(V.productIndex || 0); });
  mount(want = V.productIndex || 0).then(function(){
    if(glStatus) glStatus.style.display = "none";
    var glPoster = document.getElementById("glPoster");
    if(glPoster){ glPoster.classList.add("gone"); setTimeout(function(){ glPoster.style.display = "none"; }, 850); }
    requestFrame();
    setTimeout(function(){ PRODUCTS.forEach(function(_, i){ fetchProduct(i); }); }, 1200);
  }, function(){ if(glStatus) glStatus.textContent = "3D를 불러오지 못했습니다"; });

