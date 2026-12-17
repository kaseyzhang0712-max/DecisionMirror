"""Byte comparison against manually checked editions. No document or arbitrary URLs from clients."""
import hashlib,json,time,datetime as dt
from pathlib import Path
import requests
from check import TZ

index=json.loads(Path(__file__).with_name('originals.json').read_text('utf8'))
def verify(key):
    if key not in index: raise ValueError()
    meta=index[key]
    t=time.monotonic()
    status='unavailable'
    try:
        with requests.get(meta['url'],timeout=(8,9),stream=True,allow_redirects=False) as resp:
            if resp.status_code!=200:raise ValueError()
            digest=hashlib.sha256()
            total=0
            for chunk in resp.iter_content(65536):
                if not total and not chunk.startswith(b'%PDF-'): raise ValueError()
                total+=len(chunk)
                if total>8_000_000 or time.monotonic()-t>13:raise ValueError()
                digest.update(chunk)
            if total:status='match' if digest.hexdigest()==meta['sha256'] else 'different'
    except requests.Timeout:status='timeout'
    except (ValueError,requests.RequestException):pass
    return dict(id=key,**meta,status=status,ms=round((time.monotonic()-t)*1000),fetched=dt.datetime.now(TZ).isoformat(timespec='seconds'))
if __name__=="__main__":
    import sys
    for key in sys.argv[1:] or index:
        res=verify(key)
        print(key,res['status'],res['ms'],res['fetched'],flush=True)
