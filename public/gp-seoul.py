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
def request(url,data,headers):
    req=urllib.request.Request(url,None if data is None else json.dumps(data).encode(),{'Content-Type':'application/json',**headers})
    with http.open(req,timeout=5) as r:
        return json.loads(r.read(2000000))
def send(job):
    path=job['path']
    data=job.get('body')
    if data is not None:
        if path!='/messages/v4/send-many/detail' or list(data)!=['messages'] or len(data['messages'])!=1:
            raise ValueError()
        m=data['messages'][0]
        if m.get('type')!='LMS' or not re.fullmatch('010[0-9]{8}',m['to']) or not m['text'].endswith('무료수신거부 080-500-4233'):
            raise ValueError()
        if not 9<=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).hour<20:
            raise ValueError()
    elif path.split('?')[0] not in ('/senderid/v1/numbers/active','/iam/v1/black/','/messages/v4/list'):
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
