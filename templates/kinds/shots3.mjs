// 뒤에 확보한 사진(templates/media/v3)을 업종마다 어느 자리에 먼저 쓸지 적는다. i 는 품목 순서와 짝이라 빈칸(-)을 남긴다.
// 출처와 이용 조건은 templates/media/stock.json 에 있고, 표시 의무가 있는 사진은 화면 맨 아래에 저절로 적힌다. rest 는 업종 사진이 모자랄 때만 쓴다.
export const ADD={
 phonestore:{h:'x-shop1 c200002830',x:'x-shop2 c138310313',w:'c187535595',i:'c203185434 c187535595 s804 c199934781 s794 s810 s811',g:'c199748389 c175127340 c202142792 c175279238 c116382604'},
 phone:{g:'c175127340 c116382604 c138310313 c202164917'},
 laptop:{h:'c187270869',i:'c202892931 s822 s821 c186108149 v-gram v-rog',g:'c202892942 c187270870 c185919431 c202892921'},
 gym:{w:'c197215259 c149346785',i:'a-gym-machine c149346785 c194887861 s325 c197215259 -'},
 hair:{h:'s298 c180549243',x:'c152759009',w:'s296 c66692090',i:'- hair-clean-perm hair-clean-dye hair-clean-magic c66692090 hair-clean-clinic'},
 dental:{x:'c62051209'},
 academy:{x:'c144065453'},
 company:{x:'c58854696'},
 furniture:{g:'c61714376 c142924968'},
 bicycle:{g:'c197166085 c197166083 c197166088 c197166090 c197164860'},
 tennis:{h:'c171388766',x:'c112470082',g:'c170696292 c144065483'},
 swimming:{x:'c156123707',i:'c156123707 s6 s10 s7 s38'},
 banchan:{g:'c65344998 c59145878 c143592543'},
 jeon:{g:'c61357529 c163757262'},
 church:{rest:'s1624 s1622 s160|s443 s59|s353|s968|s160 s443 s349 s968 s59 s978 s64 s58'}, // 비었을 때 고층 건물 대신 쓰는 조용한 공간
 craft:{i:'s581 s585 s582 s580 s989'},
 usedcar:{g:'c181788280'}
}
const L=s=>s.split(' ').map(x=>x==='-'?'':x)
export const grow=(shots,add)=>Object.fromEntries(Object.entries(shots).map(([k,v])=>[k,!add[k]?v:k==='i'?L(add[k]):[...new Set([...L(add[k]),...v])]]))
