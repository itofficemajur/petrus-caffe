"""Download the verified home-page media discovered in the source DOM and CSS."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
import json
import re

root = Path(__file__).resolve().parents[1]
source = root / 'migration/source'
dest = root / 'public/images/home'
dest.mkdir(parents=True, exist_ok=True)
inspection = json.loads((source / 'inspection.json').read_text())
urls = set()
for row in inspection['backgrounds']:
    urls.update(re.findall(r'url\("([^"]+)"\)', row['background']))
base = 'https://petruscaffe.com'
urls.update(base + path for path in [
 '/wp-content/uploads/2021/10/Petrus-logo-yellow.png',
 '/wp-content/uploads/2021/11/Petrus-mobile-jelovnik.png',
 '/wp-content/uploads/2021/11/Petrus-mobile-meni.png',
 '/wp-content/uploads/2020/09/Petrus-favicon-400x400.png'
])
urls.update(base + '/wp-content/plugins/translatepress-multilingual/assets/images/flags/' + flag + '.png' for flag in ['en_GB','de_DE','hu_HU','ru_RU','sr_RS'])

def download(url):
    if urlsplit(url).hostname != 'petruscaffe.com':
        raise ValueError('Unexpected source domain')
    name = urlsplit(url).path.split('/')[-1]
    if (dest / name).exists():
        return {'source': url, 'local': '/images/home/' + name, 'bytes': (dest / name).stat().st_size}
    req = Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urlopen(req, timeout=30) as response:
        data = response.read(20 * 1024 * 1024)
        mime = response.headers.get_content_type()
    if not mime.startswith('image/'):
        raise ValueError('Unexpected image MIME: ' + mime)
    (dest / name).write_bytes(data)
    print(name, len(data), flush=True)
    return {'source': url, 'local': '/images/home/' + name, 'bytes': len(data)}

with ThreadPoolExecutor(max_workers=5) as pool:
    assets = list(pool.map(download, sorted(urls)))
# This source SVG was inspected: paths/styles and a PNG data URI shadow only, no scripts, external
# references, event attributes or foreignObject. It is used as an image, never HTML.
svg = inspection['svgs'][0]
if re.search(r'<script|foreignObject|\son\w+\s*=|(?:href|xlink:href)\s*=\s*["\'](?:https?:|javascript:|data:(?!image/png;base64,))', svg, re.I):
    raise ValueError('Review required: unexpected active SVG content')
(dest / 'petrus-emblem.svg').write_text(svg)
assets.append({'source': 'https://petruscaffe.com/#hero-inline-svg', 'local': '/images/home/petrus-emblem.svg'})
(dest / 'petrus-ornament.svg').write_text(inspection['svgs'][1])
assets.append({'source': 'https://petruscaffe.com/#footer-inline-svg', 'local': '/images/home/petrus-ornament.svg'})
(root / 'migration/home-assets.json').write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n')
print('Saved', len(assets), 'verified home assets')
