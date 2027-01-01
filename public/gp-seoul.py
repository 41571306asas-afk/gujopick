#!/usr/bin/env python3
"""Gujopick TM: outbound-only SOLAPI worker, Ubuntu 24.04."""
import sys, pathlib, os, secrets, hashlib, urllib.request, urllib.error, json, time, subprocess, datetime, re
ROOT=pathlib.Path('/etc/gujopick-tm')
SERVICE='gujopick-tm.service'
RPC='https://glwjgiqoozvvdztflwfp.supabase.co/rest/v1/rpc/gp_seoul_poll'
PUBLIC='sb_publishable_1igcvauVncWswrDk0FR1mA_bTpx5V2E'
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None
http=urllib.request.build_opener(NoRedirect(),urllib.request.ProxyHandler({}))
def request(url,data,headers,wait=5,method=None):
    req=urllib.request.Request(url,None if data is None else json.dumps(data).encode(),{'Content-Type':'application/json',**headers},method=method)
    with http.open(req,timeout=wait) as r:
        return json.loads(r.read(2000000))
# 페이플 정산지급대행. 페이플은 등록한 고정 주소에서 온 요청만 받는다. 정해 둔 주소로만 보낸다
HUB={'live':'https://hub.payple.kr','test':'https://demohub.payple.kr'}
HUB_PATHS=('/oauth/token','/inquiry/real_name','/account/remain','/transfer/request','/request/result/group_key','/transfer/execute','/transfer/result')
def hub(job):
    if job['hub'] not in HUB or job['path'] not in HUB_PATHS or not isinstance(job.get('body'),dict):
        raise ValueError()
    head={'Cache-Control':'no-cache'}
    if job.get('auth'):
        if not re.fullmatch(r'Bearer [\w.\-~+/=]{4,4000}',job['auth']):
            raise ValueError()
        head['Authorization']=job['auth']
    try:
        return request(HUB[job['hub']]+job['path'],job['body'],head,9)
    except urllib.error.HTTPError as e:
        # 거절도 답이다. 까닭(result, message)을 그대로 돌려준다
        return json.loads(e.read(200000))
# 구조픽 카톡(알림톡). 정해 둔 문구 두 가지를 등록하고 심사를 요청하고, 심사를 통과한 문구로만 한 건씩 보낸다
TALK=('구조픽 무료 공개 종료 예정','구조픽 무료 공개 종료')
def talk(path,data,method):
    if method is not None:
        return method=='PUT' and data is None and re.fullmatch('/kakao/v2/templates/[A-Za-z0-9]{8,60}/inspection',path) is not None
    if path=='/kakao/v2/templates':
        return isinstance(data,dict) and data.get('name') in TALK and str(data.get('content')).startswith('[구조픽] 무료 공개 종료')
    if path!='/messages/v4/send-many/detail' or not isinstance(data,dict) or list(data)!=['messages'] or len(data['messages'])!=1:
        return False
    m=data['messages'][0]
    k=m.get('kakaoOptions')
    return (m.get('type')=='ATA' and set(m)=={'type','to','from','kakaoOptions'} and re.fullmatch('010[0-9]{8}',m['to']) is not None
        and set(k)=={'pfId','templateId','disableSms','variables'} and k['disableSms'] is True
        and re.fullmatch('[A-Za-z0-9]{8,60}',k['pfId']) is not None and re.fullmatch('[A-Za-z0-9]{8,60}',k['templateId']) is not None
        and 8<=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).hour<21)
def send(job):
    if 'hub' in job:
        return hub(job)
    path=job['path']
    data=job.get('body')
    method=job.get('method')
    if method is not None or path=='/kakao/v2/templates' or (data is not None and data.get('messages') and data['messages'][0].get('type')=='ATA'):
        if not talk(path,data,method):
            raise ValueError()
        return request('https://api.solapi.com'+path,data,{'Authorization':job['auth']},9,method)
    if data is not None:
        if path!='/messages/v4/send-many/detail' or list(data)!=['messages'] or len(data['messages'])!=1:
            raise ValueError()
        m=data['messages'][0]
        # 비밀번호 인증번호는 광고가 아니라서 밤에도 보낸다. 정해 둔 문장만 통과한다
        code=m.get('type')=='SMS' and re.fullmatch('01[016789][0-9]{7,8}',m['to']) and re.fullmatch(r'\[구조픽\] 인증번호 [0-9]{6}\n5분 안에 넣어 주세요\. 다른 사람에게 알려 주지 마세요\.',m['text'])
        if not code:
            if m.get('type')!='LMS' or not re.fullmatch('010[0-9]{8}',m['to']) or not m['text'].endswith('무료수신거부 080-500-4233'):
                raise ValueError()
            if not 9<=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).hour<20:
                raise ValueError()
    elif path.split('?')[0] not in ('/senderid/v1/numbers/active','/iam/v1/black/','/messages/v4/list','/kakao/v2/channels','/kakao/v2/templates/','/kakao/v2/templates/categories'):
        raise ValueError()
    return request('https://api.solapi.com'+path,data,{'Authorization':job['auth']})
def run():
    token=(pathlib.Path(os.environ['CREDENTIALS_DIRECTORY'])/'token').read_text().strip()
    def rpc(**kw):
        return request(RPC,{'token':token,**kw},{'apikey':PUBLIC})
    fast=0
    while True:
        try:
            q=rpc()
            if 'task' in q:
                fast=time.monotonic()+25
                try:
                    result={'ok':True,'value':send(q['request'])}
                except Exception:
                    result={'ok':False}
                rpc(task=q['task'],result_body=result)
                continue
            time.sleep(0.55 if time.monotonic()<fast else 8)
        except Exception:
            time.sleep(8)
def install():
    if os.getuid()!=0:
        sys.exit('sudo required')
    if '64.176.239.169' not in subprocess.check_output(['ip','-4','-o','addr','show'],text=True).replace('/',' ').split():
        sys.exit('서울 서버 주소 불일치. 설치 중지')
    ROOT.mkdir(mode=0o700,exist_ok=True)
    key=ROOT/'token'
    if not key.exists():
        with key.open('x') as f:
            os.fchmod(f.fileno(),0o600)
            f.write(secrets.token_hex(32))
    subprocess.run(['install','-m','755',str(pathlib.Path(__file__).resolve()),'/usr/local/bin/gp-seoul.py'],check=True)
    unit=pathlib.Path('/etc/systemd/system')/SERVICE
    unit.write_text("""[Unit]
Description=Gujopick TM Seoul SMS
After=network-online.target
[Service]
DynamicUser=yes
LoadCredential=token:/etc/gujopick-tm/token
ExecStart=/usr/bin/python3 -I /usr/local/bin/gp-seoul.py run
Restart=on-failure
RestartSec=12
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
MemoryMax=96M
[Install]
WantedBy=multi-user.target
""")
    for cmd in [['daemon-reload'],['enable',SERVICE],['restart',SERVICE],['is-active',SERVICE]]:
        subprocess.run(['systemctl',*cmd],check=True)
    print('TM 연결 코드:',hashlib.sha256(key.read_bytes()).hexdigest())
if __name__=='__main__':
    if sys.argv[1:]==['install']: install()
    elif sys.argv[1:]==['run']: run()
