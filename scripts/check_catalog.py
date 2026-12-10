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
expected_cl={'cl-01':'b1876ba2d6fc4d2c1ba9271f8e9fe2d650bf51d3','cl-02':'bad0031744511050281c8d7145f5a4edb7582e35','cl-04':'519177458eb9c22377aafba3e6cdca2b9b7c2285','cl-05':'3a2cfe84cd66d086bee01e9391486a6cec7855be','cl-06':'8c19b124dcb8feec7b5e161f87f56c8ab5a62979','cl-12':'077fb24558a636c6e3364304cc2ce36d67181e65','cl-24':'30b07edf371234cef5ba9ae279d4b7e4e449a9fb','cl-27':'cf94fcdb6f4f0d58a4106ac2c3e99b6bd0563493','mt-01':'dde197c476863369b303a7335a6886527354e98a','mt-02':'0ea9efa39956566e0b7595749aaf2d8b6d51a0b3','mt-03':'9bdb21b23a61fc3e9a9c4f6e262aa23f5542bbeb','mt-04':'44f5907b08429cfa5036669d723366cf8879579d'}
for x in items:
 source=ROOT/'public'/x['source_html'].lstrip('/');data=source.read_bytes()
 assert hashlib.sha256(data).hexdigest()==x['source']['sha256']
 blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest();assert blob==expected_cl[x['id']],x['id']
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
