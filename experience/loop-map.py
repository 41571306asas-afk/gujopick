"""Regenerate with python3 loop-map.py public/assets/video-brand-*.mp4 (FFmpeg 5+).
Only metadata is stored. All AVC samples must be byte identical."""
import base64,gzip,hashlib,json,struct,subprocess,sys
from pathlib import Path
maps={}
for name in sorted(sys.argv[1:]):
    data=Path(name).read_bytes()
    mux=subprocess.check_output(['ffmpeg','-loglevel','error','-i',name,'-map','0:v','-c','copy',
        '-movflags','+frag_keyframe+empty_moov+default_base_moof+negative_cts_offsets',
        '-frag_duration','1000000','-f','mp4','pipe:1'])
    i=0
    samples=bytearray()
    head=bytearray()
    while i<len(mux):
        n,tag=struct.unpack_from('>I4s',mux,i)
        assert n>=8
        if tag==b'mdat':
            head.extend(mux[i:i+8])
            samples.extend(mux[i+8:i+n])
        elif tag!=b'mfra':
            head.extend(mux[i:i+n])
        i+=n
    start=data.index(samples)
    assert samples and start+len(samples)<=len(data)
    maps[hashlib.sha256(data).hexdigest()]=[start,base64.b64encode(gzip.compress(head,mtime=0)).decode()]
Path(__file__).with_name('loop-map.json').write_text(json.dumps(maps,indent=2)+'\n')
