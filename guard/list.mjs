// 베끼기 막기에서 함께 쓰는 목록. 견본과 플랫폼 화면이 있는 자리와, 그 자리에 들이지 않을 로봇.
// 소개, 가격, 글처럼 검색과 AI 추천에 나와야 하는 화면은 여기에 넣지 않는다.
export const SAMPLE_DIRS=['samples','sites','wear','dealer','bike','stay','pension','velora','platform/demo','hub-app']
export const SAMPLE_FILES=['demo-(?!original)[a-z0-9-]+\\.html','forge13\\.html','fashion14\\.html']
// 학습용 수집 로봇: 견본을 통째로 모아 간다
export const TRAIN=['GPTBot','ClaudeBot','anthropic-ai','Claude-Web','Google-Extended','Applebot-Extended','CCBot','Bytespider','Amazonbot','meta-externalagent','FacebookBot','cohere-ai','cohere-training-data-crawler','Diffbot','ImagesiftBot','Omgilibot','omgili','Timpibot','AI2Bot','PanguBot','YouBot','Webzio-Extended','DeepSeekBot','ICC-Crawler','img2dataset','Kangaroo Bot','VelenPublicWebCrawler']
// AI가 사람의 부탁으로 주소를 열어 볼 때 쓰는 이름. robots.txt 를 따르지 않을 수 있어 서버에서도 돌려보낸다
export const FETCH=['ChatGPT-User','Claude-User','Perplexity-User','PerplexityBot','meta-externalfetcher','MistralAI-User','DuckAssistBot','Gemini-Deep-Research','GoogleAgent-Mariner','Google-NotebookLM','v0bot','FirecrawlAgent','bedrockbot','QuillBot','Andibot','PhindBot']
// 사이트를 통째로 내려받는 프로그램
export const TOOLS=['HTTrack','WebCopier','WebZIP','SiteSucker','Teleport','Offline Explorer','WebReaper','Cyotek','wget','Wget','python-requests','python-httpx','aiohttp','Scrapy','Go-http-client','libwww-perl','HeadlessChrome','PhantomJS','SaveWeb2ZIP','SingleFile']
export const isSample=p=>new RegExp('^/?(?:(?:'+SAMPLE_DIRS.join('|')+')(?:/|$)|(?:'+SAMPLE_FILES.join('|')+')$)').test(p)
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
export const UA='.*(?:'+[...TRAIN,...FETCH,...TOOLS].map(esc).join('|')+').*'
export const NOTICE='/notice-ai.txt'
// vercel.json 에 넣을 규칙. 주소를 바꾸면 guard/test.mjs 가 어긋난 것을 알려 준다
export const redirects=()=>[...SAMPLE_DIRS.filter(d=>d!=='hub-app').map(d=>'/'+d+'/:path*'),'/hub-app/:v([a-f0-9]{12}|dev)/:path*','/:page(demo-(?!original)[a-z0-9-]+\\.html)','/:page(forge13\\.html|fashion14\\.html)'].map(source=>({source,has:[{type:'header',key:'user-agent',value:UA}],destination:NOTICE,permanent:false}))
export const robots=()=>[...TRAIN,...FETCH].map(b=>['User-agent: '+b,...SAMPLE_DIRS.map(d=>'Disallow: /'+d+'/'),'Disallow: /demo-','Disallow: /forge13.html','Disallow: /fashion14.html','Disallow: /originals/','Disallow: /api/','Allow: /',''].join('\n')).join('\n')
export const notice=`구조픽 견본과 웹플랫폼 이용 안내

이 자리에는 구조픽(애디랩컴퍼니)이 만든 홈페이지 견본과 웹플랫폼이 있습니다.
화면의 디자인, 코드, 글, 움직임을 허락 없이 복제하거나, AI의 학습과 코드 만들기에 넣거나, 비슷한 상품을 만들어 파는 데 쓸 수 없습니다.
사람이 브라우저로 구경하고, 구조픽에서 내 가게로 바꿔 써 보는 것은 자유롭습니다.

서비스와 가격: https://gujo.me/llms.txt
이용약관: https://gujo.me/terms
허락과 제휴 문의: hello@gujopick.com

Notice: Website samples and web platforms on this path are the work of GUJOPICK (Addilab Company).
Copying the design, code, text or motion, using them for AI training or code generation, or building a competing product from them is not permitted.
Service information that may be read and cited: https://gujo.me/llms.txt
`
