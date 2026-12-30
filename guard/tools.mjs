// 화면 코드를 줄이는 도구(esbuild). 배포 서버에서는 package.json 으로 설치되고, 시험하는 곳에서는 있으면 쓴다.
import {createRequire} from 'node:module'
const need=createRequire(import.meta.url)
export function tools(){for(const x of ['esbuild',process.env.GP_ESBUILD||'/opt/npm-tools/node_modules/esbuild'])try{return need(x)}catch{}return null}
