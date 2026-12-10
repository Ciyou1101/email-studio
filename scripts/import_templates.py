"""Prepare source-backed demonstration templates. Preserve upstream originals."""
from pathlib import Path
from lxml import html, etree
import concurrent.futures, hashlib, json, re, urllib.request

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
ASSETS = PUBLIC / 'assets'
ASSETS.mkdir(parents=True, exist_ok=True)
PHOTOS = {
    'food': 'photo-1540189549336-e6e99c3679fe',
    'interior': 'photo-1600210492486-724fe5c67fb0',
    'travel': 'photo-1464822759023-fed622ff2c3b',
    'fashion': 'photo-1483985988355-763728e1935b',
    'work': 'photo-1496181133206-80ce9b88a853',
    'coffee': 'photo-1447933601403-0c6688de566e',
}

def photo(item):
    key, photo_id = item
    url = f'https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w=1000&q=82'
    dest = ASSETS / (key + '.jpg')
    if not dest.exists():
        with urllib.request.urlopen(url, timeout=50) as r:
            data = r.read()
        if len(data) < 3000:
            raise ValueError(f'Invalid image: {key}')
        dest.write_bytes(data)
    return {'file': '/assets/' + dest.name, 'url': url, 'provider': 'Unsplash', 'license_url': 'https://unsplash.com/license', 'use': 'Demonstration photography; not a brand product or endorsement'}

with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    credits = list(pool.map(photo, PHOTOS.items()))
(ASSETS / 'credits.json').write_text(json.dumps(credits, indent=2) + '\n')

# Original code-native illustrative marks, rendered to PNG for email compatibility.
import cairosvg
for name, color, symbol in [('mark', '#7257dc', '✦'), ('detail', '#ac8e62', '+')]:
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" rx="36" fill="{color}"/><path d="M80 24 Q85 75 136 80 Q85 85 80 136 Q75 85 24 80 Q75 75 80 24" fill="#fff"/></svg>'
    cairosvg.svg2png(bytestring=svg.encode(), write_to=str(ASSETS / (name + '.png')))

CL = '3018557fe943fb1c3e3367aa52d39b2fca44f725'
MT = '79d0e3a132c9fc901444d183801dc9a3c77da94e'
specs = [
    ('cl-01', 'colorlib/1/source.html', 'The tasting room', '餐饮与生活方式', 'editorial', 'food', '#ac793e', 'Restaurant / Lifestyle', '餐饮／生活方式', 'Image-led long-form story', '大图叙事与多段图文', '1/index.html'),
    ('cl-02', 'colorlib/2/source.html', 'A better way to work', '服务与功能介绍', 'service', 'work', '#355b65', 'SaaS / Services', '软件／专业服务', 'Alternating features and benefit columns', '交错图文与优势多栏', '2/index.html'),
    ('cl-04', 'colorlib/4/source.html', 'Stories worth opening', '内容精选通讯', 'newsletter', 'interior', '#a06446', 'Media / Creative', '媒体／创意', 'Editorial cards and article grid', '编辑卡片与文章网格', '4/index.html'),
    ('cl-05', 'colorlib/5/source.html', 'Somewhere different', '旅行目的地专题', 'event', 'travel', '#467e78', 'Travel / Hospitality', '旅游／酒店', 'Destination mosaic and trip guidance', '目的地拼贴与出行指引', '5/index.html'),
    ('cl-06', 'colorlib/6/source.html', 'The new collection', '新品系列上架', 'launch', 'fashion', '#9f5267', 'Retail / Fashion', '零售／时尚', 'Product grid and repeated shopping actions', '商品网格与购买入口', '6/index.html'),
    ('cl-12', 'colorlib/12/source.html', 'Still on your mind', '购物车提醒', 'recovery', 'coffee', '#1d8e88', 'Ecommerce', '电商', 'Item summary with a single recovery action', '商品清单与单一挽回行动', '12/index.html'),
    ('cl-24', 'colorlib/24/source.html', 'The weekly edit', '杂志式文字通讯', 'newsletter', 'interior', '#46566c', 'Media / Newsletter', '媒体／订阅', 'Typography-led digest without a large hero', '文字主导的摘要通讯', '24/index.html'),
    ('cl-27', 'colorlib/27/source.html', 'A reason to return', '权益召回', 'recovery', 'fashion', '#c54c42', 'Retail / Membership', '零售／会员', 'Oversized offer typography and short updates', '大字号权益与更新摘要', '27/index.html'),
    ('mt-01', 'mailteorite/html/account-activation/01-welcome-donation-activation.html', 'A meaningful beginning', '欢迎与账户启用', 'welcome', 'travel', '#417d61', 'Community / Nonprofit', '社区／公益', 'Welcome letter with activation and next steps', '欢迎信与启用步骤', 'html/account-activation/01-welcome-donation-activation.html'),
    ('mt-02', 'mailteorite/html/product-launch/02-teaser-mystery.html', 'Something is coming', '新品悬念预告', 'launch', 'work', '#6554a7', 'Product / Technology', '产品／科技', 'Teaser sequence and bold product reveal', '悬念铺陈与新品揭晓', 'html/product-launch/02-teaser-mystery.html'),
    ('mt-03', 'mailteorite/html/newsletter/01-weekly-data-analysis.html', 'The bigger picture', '数据与洞察简报', 'newsletter', 'work', '#3b6495', 'Research / Business', '研究／商业', 'Data-led briefing with grouped insights', '数据简报与分组洞察', 'html/newsletter/01-weekly-data-analysis.html'),
    ('mt-04', 'mailteorite/html/reengagement/02-anniversary-milestone.html', 'Made possible together', '品牌周年与感谢', 'lifecycle', 'coffee', '#9b642a', 'Community / Brand', '社区／品牌', 'Milestone celebration and impact story', '周年庆祝与成果叙事', 'html/reengagement/02-anniversary-milestone.html'),
]

specs += json.loads((ROOT / "catalog/import-specs.json").read_text())
previous = {x["id"]:x for x in json.loads((ROOT/"catalog/index.json").read_text())["templates"]}
entries = []
for ident, relative, en, zh, purpose, image, color, industry_en, industry_zh, structure_en, structure_zh, upstream_path in specs:
    source_path = PUBLIC / 'templates' / relative
    raw = source_path.read_text()
    raw_bytes = source_path.read_bytes()
    # Keep source.html byte-identical; only adapted.html is modified.
    doc = html.document_fromstring(raw)
    for el in doc.xpath('//script|//iframe|//object|//embed|//form|//link[@rel="stylesheet"]'):
        el.drop_tree()
    for el in doc.iter():
        if not isinstance(el.tag, str):
            continue
        for attr in list(el.attrib):
            if attr.lower().startswith('on'):
                del el.attrib[attr]
        for attr in ['style', 'background']:
            value = el.get(attr)
            if value:
                value = re.sub(r'url\([^)]+\)', f'url(/assets/{image}.jpg)', value)
                if attr == 'background' and not value.startswith('#'):
                    value = f'/assets/{image}.jpg'
                el.set(attr, value)
    for style in doc.xpath('//style'):
        value = re.sub(r'@import\s+url\([^)]*\)\s*;', '', style.text or '')
        style.text = re.sub(r'url\([^)]+\)', f'url(/assets/{image}.jpg)', value)
    for i, img in enumerate(doc.xpath('//img')):
        width = re.sub(r'[^\d.]', '', img.get('width', ''))
        original = img.get('src', '')
        small = (width and float(width) <= 100) or any(x in original.lower() for x in ['logo', 'icon', 'checked', 'twitter', 'facebook', 'linkedin', 'instagram', 'youtube', 'play-button', 'recipe-book', 'diet'])
        img.set('src', '/assets/mark.png' if small else f'/assets/{image}.jpg')
        img.set('alt', 'Sample brand mark' if small else f'{image.title()} — demonstration photograph')
        if not img.get('width'):
            img.set('width', '48' if small else '540')
        img.set('data-gjs-name', 'Brand mark' if small else 'Editorial image')
    for a in doc.xpath('//a'):
        txt = ''.join(a.itertext()).strip().lower()
        a.set('href', '{{unsubscribe_url}}' if 'unsubscribe' in txt else '{{primary_cta_url}}')
        a.set('target', '_blank')
    for table in doc.xpath('//table'):
        table.set('role', 'presentation')
    doc.set('lang', 'en')
    for title in doc.xpath('//title'):
        title.text = en
    # Sample first names/platform variables never become live campaign facts.
    adapted = etree.tostring(doc, method='html', encoding='unicode', doctype='<!doctype html>')
    # MSO/VML fallbacks live inside comments, outside the element iteration above.
    adapted = re.sub(r'((?:src|background)=["\'])(images/[^"\']+)(["\'])', lambda m: m.group(1)+f'/assets/{image}.jpg'+m.group(3), adapted)
    adapted = adapted.replace('{{firstName}}', 'friend').replace('Ronald,', 'Hello,').replace('Sam.', 'friend.')
    source = 'colorlib' if ident.startswith('cl') else 'mailteorite'
    license_text = (PUBLIC / 'templates' / source / ('LICENSE-MIT' if source == 'colorlib' else 'LICENSE')).read_text()
    adapted = adapted.replace('<body', '<!-- Source-backed demonstration adaptation. All copy is sample content.\n' + license_text + '\n-->\n<body', 1)
    dest = source_path.parent / ('adapted.html' if ident in {'mt-01','mt-02','mt-03','mt-04'} or ident.startswith('cl') else source_path.stem + '.adapted.html')
    dest.write_text(adapted)
    repo = 'ColorlibHQ/email-templates' if source == 'colorlib' else 'Mailteorite/mjml-email-templates'
    commit = CL if source == 'colorlib' else MT
    entries.append({
        'id': ident, 'title': {'en': en, 'zh-CN': zh}, 'purpose': purpose,
        'industry': {'en': industry_en, 'zh-CN': industry_zh}, 'layout': {'en': structure_en, 'zh-CN': structure_zh},
        'photo_count': len([im for im in doc.xpath('//img') if '/assets/mark.png' not in im.get('src','')]), 'has_hero_background': bool(doc.xpath('//*[@background]')), 'content_slots': len([t for t in doc.body.itertext() if t.strip()]), 'accent': color, 'cover': '/assets/' + image + '.jpg',
        'source_html': '/' + str(source_path.relative_to(PUBLIC)), 'html': '/' + str(dest.relative_to(PUBLIC)),
        'source': {'repository': repo, 'commit': commit, 'path': upstream_path, 'url': f'https://github.com/{repo}/blob/{commit}/{upstream_path}', 'sha256': hashlib.sha256(raw_bytes).hexdigest(), 'git_blob_sha': hashlib.sha1(b'blob '+str(len(raw_bytes)).encode()+b'\0'+raw_bytes).hexdigest(), 'license': 'MIT', 'license_path': '/templates/' + source + '/' + ('LICENSE-MIT' if source == 'colorlib' else 'LICENSE')},
        'adapted_sha256': hashlib.sha256(dest.read_bytes()).hexdigest(), 'is_demo': True, 'stage': 'imported',
        'adaptation': {'en': 'Original source retained. External images replaced with credited demonstration photography; sample marks replace source logos. Original structure and sample copy retained for editing trials; links use explicit placeholders. Review all facts and replace sample content before use.', 'zh-CN': '保留原始源码；外部图片替换为有来源记录的示意照片，标识替换为示意图。保留原结构及示例文案用于编辑验证，链接使用明确占位。使用前需核对事实并替换示例内容。'},
        'validation': {'source': 'passed', 'license': 'passed', 'visual_review': 'not_started', 'editable': 'not_started', 'export': 'not_started', 'inbox': 'not_started'},
    })

for item in entries:
    old=previous.get(item['id'])
    if old and old['source']['sha256']==item['source']['sha256'] and old.get('adapted_sha256')==item['adapted_sha256']:
        item['validation']=old['validation'];item['stage']=old['stage']

catalog = {'schema_version': 1, 'updated_at': '2026-12-10', 'phase': 'editing_trial', 'first_release_target': {'minimum': 40, 'maximum': 60}, 'counts': {'imported': len(entries), 'editable_verified': 0, 'export_verified': 0, 'inbox_verified': 0}, 'templates': entries}
for key,stage in [('editable_verified','editable'),('export_verified','export'),('inbox_verified','inbox')]:
    catalog['counts'][key]=sum(x['validation'][stage]=='passed' for x in entries)
(ROOT / 'catalog' / 'index.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')
(PUBLIC / 'catalog.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'imported': len(entries), 'photos': len(credits), 'inbox_tested': False}))
