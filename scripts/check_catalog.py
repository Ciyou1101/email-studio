"""Verify source identity, provenance, demo safety and catalog counts offline."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[1]
catalog=json.loads((ROOT/'catalog/index.json').read_text())
public=json.loads((ROOT/'public/catalog.json').read_text())
assert catalog==public,'Catalog copies differ'
items=catalog['templates'];assert len(items)==catalog['counts']['imported']
assert len({x['id'] for x in items})==len(items)
assert len({x['source']['sha256'] for x in items})==len(items),'Duplicate source HTML'
lock={(x['repository'],x['commit'],x['path']):x['git_blob_sha'] for x in json.loads((ROOT/'catalog/upstream-lock.json').read_text())}
for x in items:
 source=ROOT/'public'/x['source_html'].lstrip('/');data=source.read_bytes()
 assert hashlib.sha256(data).hexdigest()==x['source']['sha256']
 blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest();assert blob==lock[(x['source']['repository'],x['source']['commit'],x['source']['path'])],x['id']
 assert (ROOT/'public'/x['source']['license_path'].lstrip('/')).is_file()
 adapted=(ROOT/'public'/x['html'].lstrip('/')).read_text()
 assert not re.search('<script\\b|<iframe\\b|<form\\b',adapted,re.I)
 for src in re.findall(r'<img[^>]*src="([^"]+)"',adapted):
  assert src.startswith('/assets/'),src
  assert (ROOT/'public'/src.lstrip('/')).is_file(),src
 assert '{{primary_cta_url}}' in adapted,x['id']
 assert x['is_demo'] is True
for key,stage in [('editable_verified','editable'),('export_verified','export'),('inbox_verified','inbox')]:
 assert catalog['counts'][key]==sum(x['validation'][stage]=='passed' for x in items),(key,'count mismatch')
print(json.dumps({'status':'passed','imported':len(items),'exact_upstream_blobs':len(items),'source_projects':len({x['source']['repository'] for x in items}),'inbox_tested':False}))
