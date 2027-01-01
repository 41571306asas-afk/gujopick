# 서울 서버 연결 프로그램이 정해 둔 요청만 내보내는지. 밖으로 나가지 않는다
import importlib.util,datetime,sys
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('relay','public/gp-seoul.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
out=[];m.request=lambda url,data,headers,wait=5,method=None:out.append((method or ('POST' if data is not None else 'GET'),url)) or {'ok':1}
class T(datetime.datetime):
    hour_=12
    @classmethod
    def now(c,tz=None):return datetime.datetime(2027,1,2,c.hour_,0,tzinfo=tz)
m.datetime.datetime=T
def go(path,body=None,method=None):
    j={'path':path,'auth':'x','body':body}
    if method:j['method']=method
    try:m.send(j);return True
    except Exception:return False
ata=lambda **k:{'messages':[{'type':'ATA','to':'01012345678','from':'0212345678','kakaoOptions':{'pfId':'KA01PF300000','templateId':'KA01TP300000','disableSms':True,'variables':{}}|k.pop('o',{})}|k]}
S='/messages/v4/send-many/detail';ok=[go('/kakao/v2/channels?limit=20'),go('/kakao/v2/templates/?channelId=x'),go('/kakao/v2/templates/categories'),go(S,ata()),go('/kakao/v2/templates/KA01TP300000/inspection',None,'PUT'),go('/kakao/v2/templates',{'name':'구조픽 무료 공개 종료','content':'[구조픽] 무료 공개 종료 안내'}),
 go('/senderid/v1/numbers/active'),go('/iam/v1/black/?a=1'),go(S,{'messages':[{'type':'LMS','to':'01012345678','text':'(광고) 무료수신거부 080-500-4233'}]}),go(S,{'messages':[{'type':'SMS','to':'01012345678','text':'[구조픽] 인증번호 123456\n5분 안에 넣어 주세요. 다른 사람에게 알려 주지 마세요.'}]})]
assert all(ok),ok
no=[go(S,ata(o={'disableSms':False})),go(S,ata(text='광고')),go(S,ata(to='0212345678')),go(S,{'messages':ata()['messages']*2}),go('/kakao/v2/templates',{'name':'아무거나','content':'[구조픽] 무료 공개 종료'}),go('/kakao/v2/templates/KA01TP300000',None,'DELETE'),go('/kakao/v2/templates/KA01TP300000/inspection/cancel',None,'PUT'),go('/cash/v1/balance'),go('/messages/v4/groups',None,'PUT'),go(S,{'messages':[{'type':'LMS','to':'01012345678','text':'광고'}]})]
assert not any(no),no
T.hour_=22;assert not go(S,ata());print('PASS 서울 서버',len(out))
