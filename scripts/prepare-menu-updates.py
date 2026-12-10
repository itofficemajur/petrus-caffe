import json
import re
import unicodedata
from pathlib import Path

root = Path('migration/menu-sync')
plan = json.loads((root / 'plan.json').read_text())
locales = {locale: {group['slug']: group for group in json.loads((root / f'source/{locale}.json').read_text())} for locale in ['sr', 'en', 'de', 'hu', 'ru']}
existing = json.loads((root / 'before/products-1.json').read_text()) + json.loads((root / 'before/products-2.json').read_text())
used = {entry['fields'].get(f'slug{locale.upper()}', {}).get('en-US') for entry in existing for locale in locales}
updates = []
missing = []
for item in plan:
    fields = {'price': {'en-US': item['numericPrices'][0]}, 'active': {'en-US': True}, 'menuPresentation': {'en-US': 'feature' if item['kind'] == 'manual' else item['kind']}}
    if len(item['numericPrices']) > 1:
        fields['priceAlternative'] = {'en-US': item['numericPrices'][1]}
    for locale, groups in locales.items():
        group = groups.get(item['sourceGroup'])
        product = next((product for product in (group or {}).get('products', []) if product['key'] == item['key']), None)
        if not product or not product['title']:
            missing.append((item['key'], locale))
            continue
        fields[f'title{locale.upper()}'] = {'en-US': product['title']}
        fields[f'description{locale.upper()}'] = {'en-US': product['description']}
        if not item['existingId']:
            slug = re.sub(r'[^a-z0-9-]+', '-', ''.join(char for char in unicodedata.normalize('NFKD', (product['title'] if locale != 'ru' else next(p for p in locales['en'][item['sourceGroup']]['products'] if p['key'] == item['key'])['title']).lower()) if not unicodedata.combining(char))).strip('-')[:100]
            slug = f'{slug}-{item["key"]}' if slug in used else slug
            used.add(slug)
            fields[f'slug{locale.upper()}'] = {'en-US': slug}
    if not item['existingId']:
        fields.update({key: {'en-US': value} for key, value in {'available': True, 'featured': False, 'onSale': False}.items()})
    updates.append({'key': item['key'], 'sourceGroup': item['sourceGroup'], 'targetGroup': item['targetGroup'], 'categoryId': item['categoryId'], 'entryId': item['existingId'], 'imageUrl': item['image']['url'] if item['image'] else None, 'fields': fields})
(root / 'product-updates.json').write_text(json.dumps(updates, ensure_ascii=False, indent=2) + '\n')
print('Products:', len(updates), 'Missing original translations:', missing)
if missing:
    raise SystemExit(1)
