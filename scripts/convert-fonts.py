"""Lossless WOFF2 conversion; requires fonttools[woff], brotli and uharfbuzz."""
import hashlib
import io
import json
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONT_DIRECTORY = Path(__file__).resolve().parent.parent / 'public' / 'fonts'
SAMPLE = 'Petrus ČĆŽŠĐ čćžšđ ÁÉÍÓÖŐÚÜŰ áéíóöőúüű Русский текст 0123456789'


def shape(font, weight):
    output = io.BytesIO()
    font.flavor = None
    font.save(output)
    face = hb.Face(output.getvalue())
    font = hb.Font(face)
    font.set_variations({'wght': weight})
    buffer = hb.Buffer()
    buffer.add_str(SAMPLE)
    buffer.guess_segment_properties()
    hb.shape(font, buffer)
    return [(i.codepoint, p.x_advance, p.y_advance, p.x_offset, p.y_offset)
            for i, p in zip(buffer.glyph_infos, buffer.glyph_positions)]


def outline(font, name):
    glyphs = font.getGlyphSet()
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    return pen.value


results = []
for source in sorted(FONT_DIRECTORY.glob('*.ttf')):
    target = source.with_suffix('.woff2')
    font = TTFont(source, recalcTimestamp=False)
    font.flavor = 'woff2'
    font.save(target)
    original, converted = TTFont(source), TTFont(target)
    assert original.getBestCmap() == converted.getBestCmap()
    assert original.getGlyphOrder() == converted.getGlyphOrder()
    assert original['hmtx'].metrics == converted['hmtx'].metrics
    for table in ['fvar', 'gvar', 'avar', 'HVAR', 'MVAR', 'GDEF', 'GPOS', 'GSUB', 'name']:
        if table in original:
            assert original.getTableData(table) == converted.getTableData(table), (source.name, table)
    for name in original.getGlyphOrder():
        assert outline(original, name) == outline(converted, name), (source.name, name)
    for weight in [400, 500, 600, 700]:
        assert shape(TTFont(source), weight) == shape(TTFont(target), weight)
    for table, fields in {
        'head': ['unitsPerEm'],
        'hhea': ['ascent', 'descent', 'lineGap'],
        'OS/2': ['sTypoAscender', 'sTypoDescender', 'sTypoLineGap', 'usWinAscent', 'usWinDescent'],
    }.items():
        assert all(getattr(original[table], field) == getattr(converted[table], field) for field in fields)
    results.append({'source': source.name, 'target': target.name, 'beforeBytes': source.stat().st_size,
                    'afterBytes': target.stat().st_size, 'glyphs': len(original.getGlyphOrder()),
                    'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
                    'targetSha256': hashlib.sha256(target.read_bytes()).hexdigest(),
                    'hasCyrillic': all(ord(c) in original.getBestCmap() for c in 'Русский'),
                    'hasSerbianHungarian': all(ord(c) in original.getBestCmap() for c in 'čćžšđČĆŽŠĐőűŐŰáéíóöüÁÉÍÓÖÜ')})

comparison = []
for weight in [400, 700]:
    static = TTFont(FONT_DIRECTORY / f'libre-baskerville-{weight}.ttf')
    variable = instantiateVariableFont(TTFont(FONT_DIRECTORY / 'libre-baskerville-variable.ttf'), {'wght': weight})
    cmap = static.getBestCmap()
    comparison.append({'weight': weight, 'encodedGlyphs': len(cmap),
                       'differentOutlines': sum(outline(static, cmap[cp]) != outline(variable, variable.getBestCmap()[cp]) for cp in cmap)})
print(json.dumps({'fonts': results, 'consolidationComparison': comparison,
                  'licenseSha256': hashlib.sha256((FONT_DIRECTORY / 'OFL-Libre-Baskerville.txt').read_bytes()).hexdigest()}, indent=2))
