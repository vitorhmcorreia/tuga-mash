"""Turns the letters of the logo into outlines (src/content/logo.json), so the game does not have to parse a font.
Needs: pip install fonttools brotli. Only has to run again if the letters or the font change."""
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment

f = TTFont('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')
gs, cmap, s, out = f.getGlyphSet(), f.getBestCmap(), 1 / f['head'].unitsPerEm, {}
r = lambda p: [round(p[0] * s, 4), round(p[1] * s, 4)]
for c in 'TUGAMSH':
    pen, d = DecomposingRecordingPen(gs), []
    gs[cmap[ord(c)]].draw(pen)
    for op, a in pen.value:
        if op == 'moveTo': d.append(['M', *r(a[0])])
        elif op == 'lineTo': d.append(['L', *r(a[0])])
        elif op == 'curveTo': d.append(['C', *r(a[0]), *r(a[1]), *r(a[2])])
        elif op == 'qCurveTo':
            for q, e in decomposeQuadraticSegment(a): d.append(['Q', *r(q), *r(e)])
    out[c] = {'w': round(gs[cmap[ord(c)]].width * s, 4), 'd': d}
json.dump(out, open('src/content/logo.json', 'w'), separators=(',', ':'))
print(len(out), 'letters')
