"""Packs assets/sprites-v2/frames/<who>/*.png into one web atlas per character (half size, webp + png fallback; plus a full-size @2x.webp loaded only when zoomed in)."""
import os
import json
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'assets', 'sprites-v2', 'frames')
OUT = os.path.join(ROOT, 'assets', 'sprites-v2', 'atlas')
EXPR = ['idle', 'happy', 'laugh', 'blink', 'surprised', 'focus', 'sleepy', 'pout', 'embarrassed', 'talk']
NAMES = EXPR + ['breath1', 'breath2', 'breath3', 'breath4'] + ['walk%d' % i for i in range(1, 13)]
COLS = 7
CW, CH = 180, 256


def src_name(who, n):
    if n.startswith('breath'):
        return '%s-idle-breath-%s.png' % (who, n[6:])
    if n.startswith('walk'):
        return '%s-walk-%s.png' % (who, n[4:])
    return '%s-%s.png' % (who, n)


def main():
    os.makedirs(OUT, exist_ok=True)
    rows = (len(NAMES) + COLS - 1) // COLS
    for who in ('kuro', 'yuki'):
        atlas = Image.new('RGBA', (COLS * CW, rows * CH), (0, 0, 0, 0))
        big = Image.new('RGBA', (COLS * CW * 2, rows * CH * 2), (0, 0, 0, 0))
        for i, n in enumerate(NAMES):
            im = Image.open(os.path.join(SRC, who, src_name(who, n))).convert('RGBA')
            big.paste(im, ((i % COLS) * CW * 2, (i // COLS) * CH * 2))
            im = im.resize((CW, CH), Image.LANCZOS)
            atlas.paste(im, ((i % COLS) * CW, (i // COLS) * CH))
        atlas.save(os.path.join(OUT, who + '.webp'), quality=84, method=6)
        atlas.save(os.path.join(OUT, who + '.png'), optimize=True)
        big.save(os.path.join(OUT, who + '@2x.webp'), quality=82, method=6)
    json.dump({'cols': COLS, 'cell': [CW, CH], 'names': NAMES}, open(os.path.join(OUT, 'atlas.json'), 'w'))


if __name__ == '__main__':
    main()
