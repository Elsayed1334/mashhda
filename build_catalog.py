#!/usr/bin/env python3
"""Rebuild browse.html's catalog and sitemap.xml from the pages in work/.

Run after every batch of new film pages:  python3 build_catalog.py

- Catalog: one entry per work/*.html, read from the page itself (Arabic title,
  English title, year, type, genres, poster colour, rating, trailer id).
  Existing entries keep their hand-curated fields (notably the provider list
  `w`) when the page does not carry the same information.
- Sitemap: rebuilt from data/sitemap-pages.txt (one path per line, e.g.
  work/inception.html). If that file is missing the sitemap is left untouched,
  so a batch never silently dumps hundreds of URLs into it.
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(ROOT, 'work')
BROWSE = os.path.join(ROOT, 'browse.html')
SITEMAP = os.path.join(ROOT, 'sitemap.xml')
KEEP = os.path.join(ROOT, 'data', 'sitemap-pages.txt')
BASE = 'https://mashhad.itqan-ifrs.com/'

PROVIDERS = {
    'netflix': 'netflix', 'shahid': 'shahid', 'primevideo': 'prime',
    'amazon': 'prime', 'disneyplus': 'disney', 'apple': 'apple',
    'osn': 'osn', 'starzplay': 'starzplay', 'tod': 'tod', 'bein': 'bein',
}


def text(s):
    s = re.sub(r'<[^>]+>', '', s)
    return (s.replace('&#x27;', "'").replace('&amp;', '&')
             .replace('&quot;', '"').replace('&nbsp;', ' ').strip())


def parse_page(path):
    html = open(path, encoding='utf-8').read()
    slug = os.path.basename(path)[:-5]
    h1 = re.search(r'<h1>(.*?)</h1>', html, re.S)
    en = re.search(r'<span class="en">(.*?)</span>', html, re.S)
    if not en:
        en = re.search(r'"@type":\s*"(?:Movie|TVSeries)"[^}]*?"name":\s*"([^"]+)"', html, re.S)
    if not en:
        en = re.search(r'alt="[^"]*\(([^)]+)\)"', html)
    year = re.search(r'"datePublished":\s*"(\d{4})"', html)
    kind = re.search(r'"@type":\s*"(Movie|TVSeries|TVEpisode)"', html)
    genres = re.findall(r'href="\.\./genre/([^"]+)\.html"', html)
    colour = re.search(r'class="poster"[^>]*style="--c:([^";]+)', html)
    rating = re.search(r'class="ring"[^>]*--p:([0-9.]+)', html)
    trailer = re.search(r'youtube(?:-nocookie)?\.com/embed/([A-Za-z0-9_-]{6,})', html)
    poster = re.search(r'class="p-img" src="(https?://[^"]+)"', html)
    provs = []
    for href in re.findall(r'href="(https?://[^"]+)"[^>]*class="watch"', html) + \
                re.findall(r'class="watch"[^>]*href="(https?://[^"]+)"', html):
        host = re.sub(r'^https?://(www\.)?', '', href).split('/')[0]
        for key, name in PROVIDERS.items():
            if key in host and name not in provs:
                provs.append(name)
    g = []
    for x in genres:
        if x not in g:
            g.append(x)
    entry = {
        's': slug,
        'a': text(h1.group(1)) if h1 else '',
        'e': text(en.group(1)) if en else '',
        'y': int(year.group(1)) if year else 0,
        't': 'series' if (kind and kind.group(1) == 'TVSeries') else 'film',
        'g': g,
        'p': g[0] if g else '',
        'r': round(float(rating.group(1)) / 10.0, 1) if rating else 0,
        'v': trailer.group(1) if trailer else '',
        'c': colour.group(1).strip() if colour else 'var(--g-drama)',
        'w': provs,
        '_poster': poster.group(1) if poster else '',
    }
    return entry


def main():
    page = open(BROWSE, encoding='utf-8').read()
    m = re.search(r'(<script id="cat-data" type="application/json">)(.*?)(</script>)', page, re.S)
    if not m:
        raise SystemExit('catalog block not found in browse.html')
    old = {e['s']: e for e in json.loads(m.group(2))}
    order = [e['s'] for e in json.loads(m.group(2))]

    entries = {}
    for path in sorted(glob.glob(os.path.join(WORK, '*.html'))):
        e = parse_page(path)
        prev = old.get(e['s'], {})
        if not e['w']:
            e['w'] = prev.get('w', [])
        if not e['r']:
            e['r'] = prev.get('r') or 0
        if not e['v']:
            e['v'] = prev.get('v', '')
        if not e['e']:
            e['e'] = prev.get('e', '')
        if not e['a']:
            e['a'] = prev.get('a', '')
        e.pop('_poster', None)
        entries[e['s']] = e

    known = [entries[s] for s in order if s in entries]
    fresh = [entries[s] for s in entries if s not in old]
    fresh.sort(key=lambda d: (-d['r'], d['y'], d['s']))
    data = known + fresh
    body = json.dumps(data, ensure_ascii=False)
    # the intro line's work count is generated from the catalog, never typed by hand
    page = re.sub(r'[\d\u0660-\u0669]+(\s*)عمل في الدليل',
                  '%d\\1عمل في الدليل' % len(data), page, count=1)
    # the count edit can change the page length, so re-find the block before slicing
    m = re.search(r'(<script id="cat-data" type="application/json">)(.*?)(</script>)', page, re.S)
    if not m:
        raise SystemExit('catalog block lost after the count edit')
    open(BROWSE, 'w', encoding='utf-8').write(page[:m.start(2)] + body + page[m.end(2):])

    if os.path.exists(KEEP):
        paths = [l.strip() for l in open(KEEP, encoding='utf-8') if l.strip()]
        # keep the lastmod already published for a URL; new URLs get today's date
        prev_mod = {}
        if os.path.exists(SITEMAP):
            for loc, mod in re.findall(
                    r'<loc>([^<]+)</loc>(?:<lastmod>([^<]+)</lastmod>)?',
                    open(SITEMAP, encoding='utf-8').read()):
                prev_mod[loc] = mod
        import datetime
        today = datetime.date.today().isoformat()
        urls = []
        for p in paths:
            loc = BASE if p == '/' else BASE + p
            urls.append('<url><loc>%s</loc><lastmod>%s</lastmod></url>'
                        % (loc, prev_mod.get(loc) or today))
        xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
               + '\n'.join(urls) + '\n</urlset>\n')
        open(SITEMAP, 'w', encoding='utf-8').write(xml)

    print('catalog entries: %d (kept %d, added %d)' % (len(data), len(known), len(fresh)))


if __name__ == '__main__':
    main()
