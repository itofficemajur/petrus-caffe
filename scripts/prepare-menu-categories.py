import json
from pathlib import Path
root = Path('migration/menu-sync')
categories = json.loads((root / 'before/categories.json').read_text())
plan = json.loads((root / 'plan.json').read_text())
progress = json.loads((root / 'products-progress.json').read_text())
source = {locale: {group['slug']: group for group in json.loads((root / f'source/{locale}.json').read_text())} for locale in ['sr', 'en', 'de', 'hu', 'ru']}
ids = {entry['fields']['slug']['en-US']: entry['sys']['id'] for entry in categories}
link = lambda identifier: {'sys': {'type': 'Link', 'linkType': 'Entry', 'id': identifier}}
updates = []
for entry in categories:
    identifier = entry['sys']['id']
    slug = entry['fields']['slug']['en-US']
    products = [product for product in plan if product['categoryId'] == identifier]
    if not products:
        if slug == 'mesa':
            updates.append({'entryId': identifier, 'slug': slug, 'fields': {'titleSR': {'en-US': 'Meso'}, 'menuItems': entry['fields']['menuItems']}})
        continue
    refs = []
    for product in products:
        key = product['sourceGroup'] + ':' + product['key']
        if key not in progress:
            raise ValueError(f'Unfinished product: {key}')
        refs.append(link(progress[key]['id']))
    if slug == 'asian-bistro':
        # Bao buns occur between curry chicken and duck noodles on the source.
        refs.insert(3, link(ids['bao-buns']))
    fields = {'menuItems': {'en-US': refs}, 'active': {'en-US': True}}
    source_slug = products[0]['sourceGroup']
    for locale in source:
        group = source[locale][source_slug]
        if source_slug != 'deserti':
            title = group['headings'][0]['title']
            fields[f'title{locale.upper()}'] = {'en-US': title}
        if source_slug == 'deserti':
            heading_id = {'kolaci-i-torte': '0712bd1', 'sladoled': '73c275f', 'palacinke': '0363d34', 'kupovi': '112d24a'}[slug]
            fields[f'title{locale.upper()}'] = {'en-US': next(heading['title'] for heading in group['headings'] if heading['widgetId'] == heading_id)}
        if slug == 'bao-buns':
            fields[f'title{locale.upper()}'] = entry['fields'][f'title{locale.upper()}']
    updates.append({'entryId': identifier, 'slug': slug, 'fields': fields})
(root / 'category-updates.json').write_text(json.dumps(updates, ensure_ascii=False, indent=2) + '\n')
active = {ref['sys']['id'] for update in updates for ref in update['fields']['menuItems']['en-US']}
detached = []
for entry in categories:
    refs = entry['fields'].get('menuItems', {}).get('en-US', [])
    refs = refs if isinstance(refs, list) else [refs]
    for ref in refs:
        if ref['sys']['id'] not in active and ref['sys']['id'] not in ids.values():
            detached.append({'entryId': ref['sys']['id'], 'formerCategory': entry['sys']['id']})
(root / 'detached-products.json').write_text(json.dumps(detached, indent=2) + '\n')
print('Categories:', len(updates), 'Detached references:', len(detached))
