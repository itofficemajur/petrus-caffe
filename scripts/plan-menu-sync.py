import difflib
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path('migration/menu-sync')
products = json.loads((ROOT / 'before/products-1.json').read_text()) + json.loads((ROOT / 'before/products-2.json').read_text())
categories = json.loads((ROOT / 'before/categories.json').read_text())
source = json.loads((ROOT / 'source/sr.json').read_text())

def value(entry, key):
    return entry['fields'].get(key, {}).get('en-US')

def normalize(title):
    title = title.lower().replace('đ', 'dj').replace('–', '-').replace('—', '-')
    title = ''.join(char for char in unicodedata.normalize('NFKD', title) if not unicodedata.combining(char))
    return re.sub(r'[^a-z0-9]', '', title)

category_ids = {value(category, 'slug'): category['sys']['id'] for category in categories}
source_categories = {'dorucak': 'dorucak', 'supe-i-corbe': 'supe-i-corbe', 'predjela': 'starteri', 'obrok-salate': 'obrok-salate', 'prvi-sled': 'paste-i-rizota', 'riba': 'riba', 'bela-mesa': 'bela-mesa', 'crvena-mesa': 'crvena-mesa', 'burgeri': 'burgeri-i-klub', 'asian-bistro': 'asian-bistro', 'prilozi': 'prilozi', 'salate': 'salate', 'sosevi': 'sosevi'}
aliases = {
    'post-4290': '6Exz5Fg25TDiRpoFXHa6gC',
    'list-a9f3558-1': '2RxAo5o52cHXS7p8kN0ogM',
    'list-a9f3558-2': '6nvej6zswSx94fbInaSziP',
    'raspberry-pancake': '5sVLF44Tvy2PyMn2FBcLDH',
    'post-15606': '2xjnLOSfFFsUZGYr4r9lfm',
    'post-14946': '5tj2GVPcFkx9EY1Xcp5KiL',
    'post-15416': '4klRg92QKOXdxBgj5pJARq',
    'artisan-cakes': '3ZheGRBfyM0uWHRtvjP7t9',
}

def members(category_id):
    category = next(category for category in categories if category['sys']['id'] == category_id)
    refs = value(category, 'menuItems') or []
    if not isinstance(refs, list):
        refs = [refs]
    return [ref['sys']['id'] for ref in refs]

plan = []
for group in source:
    for product in group['products']:
        if product.get('widgetId') in ['b8126d7', '92f2545', 'd89ce1e'] or product['title'] in ['Povrće:', 'Delikatese:', 'Sireve:']:
            continue
        target_slug = source_categories.get(group['slug'])
        if group['slug'] == 'deserti':
            order = product.get('order', 0)
            headings = group['headings']
            if product['key'] == 'raspberry-pancake':
                target_slug = 'palacinke'
            elif product['key'] == 'artisan-cakes':
                target_slug = 'kolaci-i-torte'
            elif product['kind'] == 'manual':
                target_slug = 'sladoled' if product['key'] == 'manual-514fcca' else 'palacinke'
            elif product['kind'] == 'list':
                target_slug = 'palacinke'
            else:
                widget = product['widgetId']
                # Widget membership follows the original continuous dessert page.
                first = next(p for p in group['products'] if p['kind'] == 'feature' and p['title'] == 'Voćni Kup XL')['order']
                last = next(p for p in group['products'] if p['kind'] == 'feature' and p['title'] == 'Choco Passion')['order']
                target_slug = 'kolaci-i-torte' if order < first else 'sladoled' if order < last else 'kupovi'
        if group['slug'] == 'asian-bistro' and product.get('postId') in ['15608', '15609', '15610']:
            target_slug = 'bao-buns'
        category_id = category_ids[target_slug]
        possible = [entry for entry in products if normalize(value(entry, 'titleSR') or '') == normalize(product['title'])]
        in_category = [entry for entry in possible if entry['sys']['id'] in members(category_id)]
        matched = in_category[0] if len(in_category) == 1 else possible[0] if len(possible) == 1 else None
        if product['key'] in aliases:
            matched = next(entry for entry in products if entry['sys']['id'] == aliases[product['key']])
        prices = re.findall(r'\d+(?:[.,]\d+)?', product['price'])
        if not prices:
            raise ValueError(f'Missing source price: {product}')
        item = {**product, 'sourceGroup': group['slug'], 'sourceUrl': group['source'], 'targetGroup': target_slug, 'categoryId': category_id, 'existingId': matched['sys']['id'] if matched else None, 'numericPrices': [float(price.replace(',', '.')) for price in prices]}
        plan.append(item)
        if not matched:
            suggestions = sorted(products, key=lambda entry: difflib.SequenceMatcher(None, normalize(value(entry, 'titleSR') or ''), normalize(product['title'])).ratio(), reverse=True)[:2]
            print('NEW?', target_slug, product['key'], product['title'], [(value(entry, 'titleSR'), entry['sys']['id']) for entry in suggestions])
        elif value(matched, 'price') != item['numericPrices'][0]:
            print('PRICE', product['title'], value(matched, 'price'), '->', item['numericPrices'])

(ROOT / 'plan.json').write_text(json.dumps(plan, ensure_ascii=False, indent=2) + '\n')
print('PRODUCTS', len(plan), 'NEW', sum(not item['existingId'] for item in plan), 'PHOTOS', len({item['image']['url'] for item in plan if item['image']}))
