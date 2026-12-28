"""Check all assets, then stage only requested IDs and their credits."""
import argparse,json,hashlib,zipfile,re
from pathlib import Path
root=Path(__file__).resolve().parent
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--ids',type=Path,help='UTF-8 text with one ID per line')
p.add_argument('--out',type=Path,help='new private output directory')
p.add_argument('--allow-credits',action='store_true',help='accept attribution and license display requirements')
p.add_argument('--allow-share-alike',action='store_true',help='accept applicable share-alike terms')
p.add_argument('--allow-ai-examples',action='store_true',help='include labelled illustrative backgrounds')
a=p.parse_args()
if bool(a.ids)!=bool(a.out) or (a.out and a.out.exists()):p.error('Provide IDs and a new output directory together')
def check(x):
 if not x:raise ValueError('Invalid manifest, file or rights record')
def read(f):return json.loads((root/f).read_text(encoding='utf-8'))
def sha(b):return hashlib.sha256(b).hexdigest()
cat=read('index.json');rows=read('audit.json')['rows']
check(len(rows)==3505 and len(set(r[0] for r in rows))==3505)
allowed={r[0] for r in rows if r[4]=='keep' and r[2]=='pass' and r[3]}
found={};seen=set();idx=[]
for part in cat['packs']:
 name=part['file']
 check(re.fullmatch(r'photos-\d{3}\.zip',name))
 f=root/name
 check(f.stat().st_size==part['bytes'] and sha(f.read_bytes())==part['sha256'])
 with zipfile.ZipFile(f) as z:
  entries=json.loads(z.read('index.json'))
  check(len(z.namelist())==len(entries)+1==part['count']+1)
  for d in entries:
   uid=d['id'];file=d['path']
   check(uid not in found and not d['autoPublish'] and d['creditLine'])
   if d['kind']=='photo':
    check(uid in allowed and file==uid[8:]+'.webp' and re.fullmatch('commons-[0-9]+',uid))
    check(d['source'].startswith('https://commons.wikimedia.org/wiki/File:') and d['author'] and d['sourceSha1'])
    check(d['licenseUrl'].startswith('https://creativecommons.org/') and re.fullmatch(r'CC0|CC BY(?:-SA)? [234]\.\d',d['license']))
    check(d['attribution']==(d['license']!='CC0') and d['shareAlike']==('BY-SA' in d['license']))
   else:check(d['kind']=='ai-background' and uid in ('ai-shop-01','ai-shop-02') and file==uid+'.webp' and d['status']=='illustrative_only')
   check(z.getinfo(file).file_size==d['bytes']<5000000)
   b=z.read(file)
   check(b[:4]==b'RIFF' and b[8:12]==b'WEBP' and d['sha256']==sha(b) and d['sha256'] not in seen)
   seen.add(d['sha256']);found[uid]=(f,d)
   idx.append([uid,d['industry'],d['role'],name,d['status']])
check(idx==cat['photos'] and len(found)==cat['total'] and set(found)==allowed|{'ai-shop-01','ai-shop-02'})
print('Verified',len(found))
if a.out:
 selected=set(a.ids.read_text(encoding='utf-8').split())
 if not selected or not selected.issubset(found):p.error('Select valid IDs')
 for uid in selected:
  d=found[uid][1]
  if d.get('attribution') and not a.allow_credits:p.error('Requires --allow-credits')
  if d.get('shareAlike') and not a.allow_share_alike:p.error('Requires --allow-share-alike')
  if d['kind']=='ai-background' and not a.allow_ai_examples:p.error('Requires --allow-ai-examples')
 a.out.mkdir(parents=True);meta=[]
 for uid in sorted(selected):
  f,d=found[uid]
  with zipfile.ZipFile(f) as z:(a.out/d['path']).write_bytes(z.read(d['path']))
  meta.append(d)
 (a.out/'credits.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8')
 print('Staged',len(meta))
