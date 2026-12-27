import fs from 'node:fs'
export const read=x=>fs.readFileSync(x,'utf8')
export function hall(){
 const src=x=>read('dealer/'+x+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
 return [read('dealer/vendor/three-kit.r186.js'),
 'const Env=(()=>{',src('src/env'),'return {HALL,bayZ,baySide,setBays,U,ENV_GLSL}})();',
 'const World=(()=>{const {HALL:H,U,ENV_GLSL,bayZ,baySide}=Env;',src('src/letters'),src('src/world'),'return {Mirror,makeHall,shadowDecal,beam}})();',
 'const Showroom=(()=>{const {U,HALL:H,bayZ,baySide,setBays}=Env;const {Mirror,makeHall,shadowDecal,beam}=World;const modelOf=()=>({photo:true});',
 src('js/hall').replace('m.onload =','m.crossOrigin="anonymous";m.onload ='),'return Showroom})();',
 read('dealer/js/app.js').split('\n').slice(12,15).join('\n'),read('studio/hall-bind.js')].join('\n')
}
export function original(file,path){
 if(file==='supercar'){
  const raw=read(path+'/assets/index-e56e1dsf.js').split('var Hg=`')[1]
  return raw.slice(0,raw.indexOf('</html>')+7)
 }
 const html=read(file)
 return file==='forge13.html'?'<html><head>'+html.slice(html.indexOf('<style>'),html.indexOf('<header>'))+'</head><body>'+html.slice(html.indexOf('<header>')):html
}
