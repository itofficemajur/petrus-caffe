"""Extract only text from the verified home pages. No WordPress HTML is rendered."""
from pathlib import Path
import html
import json
import re
root = Path(__file__).resolve().parents[1]
source = root / 'migration/source'
result = {}

def widget(document, identifier):
    match = re.search('data-id="' + identifier + '".*?<div class="elementor-widget-container">(.*?)</div>', document, re.S)
    if not match:
        raise ValueError('Missing source widget: ' + identifier)
    return match[1]

def clean(value):
    return html.unescape(re.sub('<[^>]+>', '', value)).strip()

def paragraphs(document, identifier):
    return [clean(p) for p in re.findall(r'<p[^>]*>(.*?)</p>', widget(document, identifier), re.S)]

def heading(document, identifier):
    match = re.search(r'<h2[^>]*>(.*?)</h2>', widget(document, identifier), re.S)
    return clean(match[1])

for locale in ['sr', 'en', 'hu', 'de', 'ru']:
    document = (source / ('home.html' if locale == 'sr' else f'home-{locale}.html')).read_text()
    result[locale] = {
        'intro': paragraphs(document, 'c8ffd59'),
        'food': {'title': heading(document, 'b24da64'), 'paragraphs': paragraphs(document, '5e1a0a4')},
        'bar': {'title': heading(document, '309e5cb'), 'paragraphs': paragraphs(document, '577af09')},
        'ambience': {'title': heading(document, '4ef4e13'), 'paragraphs': paragraphs(document, '1cfcfc6')}
    }
(root / 'src/content').mkdir(exist_ok=True)
(root / 'src/content/home.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print('Extracted source text for', ', '.join(result))
