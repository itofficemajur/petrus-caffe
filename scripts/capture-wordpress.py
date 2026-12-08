#!/usr/bin/env python3
"""Capture public Petrus pages/assets as migration source, never execute WordPress code.

Usage: python3 scripts/capture-wordpress.py [--url https://petruscaffe.com/] [--max-pages 40]
Output is migration/source/ (HTML), public/legacy/ (media), migration/manifest.json.
Only same-site pages and wp-content/uploads assets are followed. No admin or login access.
"""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.assets = set()
        self.text = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ('script', 'style'):
            self.skip += 1
        if tag == 'a' and attrs.get('href'):
            self.links.add(attrs['href'])
        for key in ('src', 'data-src', 'data-lazy-src', 'poster'):
            if attrs.get(key):
                self.assets.add(attrs[key])
        for key in ('srcset', 'data-srcset'):
            for item in attrs.get(key, '').split(','):
                if item.strip():
                    self.assets.add(item.strip().split()[0])
        if attrs.get('href') and '/wp-content/uploads/' in attrs['href']:
            self.assets.add(attrs['href'])
        self.assets.update(re.findall(r'url\([\'"]?([^\)\'"\s]+)', attrs.get('style', '')))

    def handle_endtag(self, tag):
        if tag in ('script', 'style'):
            self.skip = max(0, self.skip - 1)

    def handle_data(self, data):
        if not self.skip and data.strip():
            self.text.append(data.strip())


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--url', default='https://petruscaffe.com/')
    args.add_argument('--max-pages', type=int, default=40)
    args.add_argument('--timeout', type=float, default=15)
    options = args.parse_args()
    origin = urlsplit(options.url)
    if origin.scheme not in ('http', 'https') or origin.hostname not in ('petruscaffe.com', 'www.petruscaffe.com'):
        args.error('Only the Petrus source domain is allowed.')
    root = Path(__file__).resolve().parents[1]
    source = root / 'migration/source'
    assets = root / 'public/legacy'
    source.mkdir(parents=True, exist_ok=True)
    assets.mkdir(parents=True, exist_ok=True)
    manifest = {'source': options.url, 'pages': [], 'assets': [], 'errors': []}
    pending, visited, media = [options.url], set(), set()

    def fetch(url):
        req = Request(url, headers={'User-Agent': 'PetrusMigration/1.0'})
        with urlopen(req, timeout=options.timeout) as response:
            if urlsplit(response.url).hostname not in ('petruscaffe.com', 'www.petruscaffe.com'):
                raise ValueError('Off-site redirect: ' + response.url)
            data = response.read(25 * 1024 * 1024 + 1)
            if len(data) > 25 * 1024 * 1024:
                raise ValueError('Asset exceeds 25 MB limit')
            return data, response.headers.get_content_type()

    while pending and len(visited) < options.max_pages:
        url = pending.pop(0)
        if url in visited:
            continue
        visited.add(url)
        try:
            raw, content_type = fetch(url)
            if content_type != 'text/html':
                continue
            html = raw.decode('utf-8', errors='replace')
            parser = PageParser()
            parser.feed(html)
            name = hashlib.sha256(url.encode()).hexdigest()[:16]
            (source / (name + '.html')).write_text(html)
            (source / (name + '.txt')).write_text('\n'.join(parser.text))
            manifest['pages'].append({'url': url, 'html': 'migration/source/' + name + '.html'})
            for link in parser.links:
                target = urlsplit(urljoin(url, link))
                if target.hostname not in ('petruscaffe.com', 'www.petruscaffe.com'):
                    continue
                if target.scheme not in ('http', 'https') or target.query:
                    continue
                if any(part in target.path for part in ('/wp-', '/feed', '/xmlrpc', '/author/', '/tag/')):
                    continue
                if Path(target.path).suffix.lower() not in ('', '.html', '.htm'):
                    continue
                normalized = urlunsplit((target.scheme, target.netloc, target.path, '', ''))
                if normalized not in visited and normalized not in pending:
                    pending.append(normalized)
            for asset in parser.assets:
                target = urlsplit(urljoin(url, asset))
                if target.hostname in ('petruscaffe.com', 'www.petruscaffe.com') and '/wp-content/uploads/' in target.path:
                    media.add(urlunsplit((target.scheme, target.netloc, target.path, '', '')))
            print('Captured', url, flush=True)
        except (HTTPError, URLError, TimeoutError, OSError, ValueError) as error:
            manifest['errors'].append({'url': url, 'error': str(error)})
            print('Failed', url, str(error), flush=True)

    for url in sorted(media):
        suffix = Path(unquote(urlsplit(url).path)).suffix.lower()
        if suffix not in ('.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.pdf', '.woff', '.woff2'):
            continue  # Skip executable formats and unreviewed SVG markup.
        try:
            raw, content_type = fetch(url)
            expected = ('image/',) if suffix not in ('.pdf', '.woff', '.woff2') else ('application/pdf', 'font/', 'application/font', 'application/octet-stream')
            if not content_type.startswith(expected):
                raise ValueError('Unexpected asset MIME: ' + content_type)
            name = hashlib.sha256(url.encode()).hexdigest()[:16] + suffix
            (assets / name).write_bytes(raw)
            manifest['assets'].append({'url': url, 'local': '/legacy/' + name, 'type': content_type})
        except (HTTPError, URLError, TimeoutError, OSError, ValueError) as error:
            manifest['errors'].append({'url': url, 'error': str(error)})
    (root / 'migration/manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    print(f"Captured {len(manifest['pages'])} pages, {len(manifest['assets'])} assets; {len(manifest['errors'])} errors.")
    return 0 if manifest['pages'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
