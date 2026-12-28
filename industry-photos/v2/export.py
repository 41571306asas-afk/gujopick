"""Verify all photos. Extract only reviewed IDs when explicitly requested."""
from pathlib import Path
import hashlib, json, zipfile, argparse, re
base = Path(__file__).resolve().parent
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--ids',type=Path,help='Text file containing one approved commons-<id> per line')
p.add_argument('--out',type=Path,help='New private staging directory')
a=p.parse_args()
if bool(a.ids)!=bool(a.out):p.error('Provide both --ids and --out or neither')
if a.out and a.out.exists():p.error('Output must be a new directory')
wanted=set(a.ids.read_text(encoding='utf-8').split()) if a.ids else set()
verified={}; hashes=set()
def check(ok):
 if not ok:raise ValueError('Catalog or photo validation failed')
def digest(bin):return hashlib.sha256(bin).hexdigest()
catalog=json.loads((base/'index.json').read_text(encoding='utf-8'))
for part in catalog['packs']:
 name=part['file']
 check(re.fullmatch(r'photos-\d{3}\.zip',name))
 path=base/name
 check(digest(path.read_bytes())==part['sha256'])
 with zipfile.ZipFile(path) as z:
  entries=json.loads(z.read('index.json'))
  check(len(entries)==part['count'] and len(z.namelist())==len(entries)+1)
  for d in entries:
   uid=d['id'];file=d['path']
   check(re.fullmatch('commons-[0-9]+',uid) and uid not in verified)
   check(file==uid[8:]+'.webp' and z.getinfo(file).file_size==d['bytes']<5_000_000)
   payload=z.read(file)
   check(payload[:4]==b'RIFF' and payload[8:12]==b'WEBP' and digest(payload)==d['sha256'] and d['sha256'] not in hashes)
   check(d['source'].startswith('https://commons.wikimedia.org/wiki/File:') and d['licenseUrl'].startswith('https://creativecommons.org/') and d['author'] and d['license'])
   check(d['autoPublish']==False and d['status']=='review')
   verified[uid]=(path,d);hashes.add(d['sha256'])
check(len(verified)==catalog['total'])
print(len(verified),'validated candidates')
if a.out:
 check(wanted and wanted.issubset(verified))
 a.out.mkdir(parents=True)
 rows=[]
 for uid in sorted(wanted):
  path,d=verified[uid]
  with zipfile.ZipFile(path) as z: (a.out/d['path']).write_bytes(z.read(d['path']))
  rows.append(d)
 (a.out/'credits.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
 print(len(rows),'extracted for private review')
