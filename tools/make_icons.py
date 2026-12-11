"""FlipMatch app icons (dev-only). Run:  python tools/make_icons.py

Draws two overlapping playing cards on a deep-teal felt table: one face-down with a crimson
lattice back, one face-up with a bold bevelled gold star. Everything is drawn here with PIL
(no source images). Rendered at 4x and downscaled with LANCZOS for smooth edges.

Writes icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png (artwork inside the
80% safe zone, full-bleed background) and icons/apple-touch-icon.png (180x180).
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'icons'
S = 2048  # working size (4x the 512 output)
random.seed(7)


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgradient(size, stops):
    """Vertical multi-stop gradient, stops = [(offset 0..1, '#hex'), ...]."""
    w, h = size
    col = Image.new('RGB', (1, h))
    px = col.load()
    for y in range(h):
        t = y / max(1, h - 1)
        for (o0, c0), (o1, c1) in zip(stops, stops[1:]):
            if o0 <= t <= o1:
                px[0, y] = mix(rgb(c0), rgb(c1), (t - o0) / max(1e-6, o1 - o0))
                break
    return col.resize((w, h))


def rounded_mask(size, radius, inset=0):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).rounded_rectangle([inset, inset, size[0] - 1 - inset, size[1] - 1 - inset], radius, fill=255)
    return m


def star_points(cx, cy, k, ro, ri, rot=-90):
    pts = []
    for i in range(2 * k):
        a = math.radians(rot + i * 180 / k)
        r = ro if i % 2 == 0 else ri
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def sparkle_points(cx, cy, s, waist=0.2):
    pts = []
    for i in range(8):
        a = math.radians(-90 + i * 45)
        r = s if i % 2 == 0 else s * waist
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def felt(size):
    """Deep-teal felt: radial light falloff, fine grain and a soft vignette."""
    w, h = size
    centre, edge = Image.new('RGB', size, rgb('#1d726b')), Image.new('RGB', size, rgb('#0b2f2e'))
    rad = Image.radial_gradient('L').resize((int(w * 1.5), int(h * 1.5)), Image.BICUBIC)
    ox, oy = int(w * 0.75 - w * 0.47), int(h * 0.75 - h * 0.42)  # light pool centred at (0.47, 0.42)
    rad = rad.crop((ox, oy, ox + w, oy + h))
    base = Image.composite(edge, centre, rad)
    noise = Image.effect_noise((w // 2, h // 2), 40).resize(size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
    noise = noise.point(lambda v: 128 + (v - 128) * 0.22)
    base = ImageChops.add(base, Image.merge('RGB', (noise, noise, noise)), 1, -128)
    fibres = Image.effect_noise((w // 6, h // 6), 60).resize(size, Image.BICUBIC).point(lambda v: 128 + (v - 128) * 0.1)
    return ImageChops.add(base, Image.merge('RGB', (fibres, fibres, fibres)), 1, -128)


def card_back(cw, ch):
    """Crimson double-line lattice back with gold rivets and a cream frame."""
    r = int(cw * 0.085)
    card = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    base = vgradient((cw, ch), [(0, '#c1304a'), (0.5, '#9e1b31'), (1, '#741021')])
    card.paste(base, (0, 0), rounded_mask((cw, ch), r))
    d = ImageDraw.Draw(card)
    cream, dark, gold = rgb('#f5e5c2'), rgb('#5a0714'), rgb('#e8bf6c')
    # lattice clipped to the inner panel
    pin = int(cw * 0.105)
    lat = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lat)
    step = cw * 0.105
    lw = max(2, int(cw * 0.022))
    # two diagonal families through the card centre so a crossing lands in the middle
    for k in range(-40, 41):
        off = k * step
        ld.line([(cw / 2 + off - ch, ch / 2 - ch), (cw / 2 + off + ch, ch / 2 + ch)], fill=cream, width=lw)
        ld.line([(cw / 2 + off + ch, ch / 2 - ch), (cw / 2 + off - ch, ch / 2 + ch)], fill=cream, width=lw)
    for k in range(-40, 41):
        off = k * step
        ld.line([(cw / 2 + off - ch, ch / 2 - ch), (cw / 2 + off + ch, ch / 2 + ch)], fill=dark, width=max(1, lw // 3))
        ld.line([(cw / 2 + off + ch, ch / 2 - ch), (cw / 2 + off - ch, ch / 2 + ch)], fill=dark, width=max(1, lw // 3))
    h = step / 2  # crossings where a + b is even, cell centres where it is odd
    for a in range(-24, 25):
        for b in range(-32, 33):
            x, y = cw / 2 + a * h, ch / 2 + b * h
            if (a + b) % 2 == 0:
                rr = cw * 0.013
                ld.ellipse([x - rr, y - rr, x + rr, y + rr], fill=gold)
            else:
                q = cw * 0.016
                ld.polygon([(x, y - q), (x + q, y), (x, y + q), (x - q, y)], fill=cream + (120,))
    panel = rounded_mask((cw, ch), int(r * 0.4), pin)
    lat.putalpha(ImageChops.multiply(lat.getchannel('A'), panel))
    card.alpha_composite(lat)
    # frame
    fi, fw = int(cw * 0.05), max(3, int(cw * 0.024))
    d.rounded_rectangle([fi, fi, cw - 1 - fi, ch - 1 - fi], int(r * 0.6), outline=cream, width=fw)
    d.rounded_rectangle([pin, pin, cw - 1 - pin, ch - 1 - pin], int(r * 0.3), outline=cream, width=max(2, fw // 2))
    return card


def card_face(cw, ch):
    """Cream face card with a bold bevelled gold star and two sparkles."""
    r = int(cw * 0.085)
    card = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    card.paste(vgradient((cw, ch), [(0, '#fffbf2'), (1, '#efe2c4')]), (0, 0), rounded_mask((cw, ch), r))
    d = ImageDraw.Draw(card)
    gold, gold_dk = rgb('#d9a644'), rgb('#9a6a14')
    fi = int(cw * 0.055)
    d.rounded_rectangle([fi, fi, cw - 1 - fi, ch - 1 - fi], int(r * 0.6), outline=gold, width=max(2, int(cw * 0.012)))
    fi2 = int(cw * 0.075)
    thin = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    ImageDraw.Draw(thin).rounded_rectangle([fi2, fi2, cw - 1 - fi2, ch - 1 - fi2], int(r * 0.45), outline=gold + (110,), width=max(1, int(cw * 0.005)))
    card.alpha_composite(thin)
    cx, cy, ro = cw / 2, ch * 0.515, cw * 0.375
    ri = ro * 0.48
    pts = star_points(cx, cy, 5, ro, ri)
    # rounded star silhouette (blur + threshold) and a darker rim under it
    m = Image.new('L', (cw, ch), 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(ro * 0.045)).point(lambda v: 255 if v > 128 else 0).filter(ImageFilter.GaussianBlur(1.2))
    rim = m.filter(ImageFilter.MaxFilter(2 * int(cw * 0.012) + 1))
    shadow = rim.filter(ImageFilter.GaussianBlur(cw * 0.02))
    card.alpha_composite(Image.merge('RGBA', (Image.new('L', (cw, ch), 120), Image.new('L', (cw, ch), 80), Image.new('L', (cw, ch), 20), shadow.point(lambda v: v * 0.45))), (0, int(cw * 0.012)))
    card.alpha_composite(Image.merge('RGBA', [Image.new('L', (cw, ch), c) for c in gold_dk] + [rim]))
    # bevelled facets lit from the top-left
    facets = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
    fd = ImageDraw.Draw(facets)
    light = math.radians(-125)
    for i in range(10):
        p, q = pts[i], pts[(i + 1) % 10]
        mx, my = (p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy
        nx = math.atan2(my, mx)
        b = 0.5 + 0.5 * math.cos(nx - light)
        fd.polygon([(cx, cy), p, q], fill=mix(rgb('#b87710'), rgb('#ffe590'), b ** 1.1))
    facets.putalpha(ImageChops.multiply(facets.getchannel('A'), m))
    card.alpha_composite(facets)
    # gloss on the upper-left of the star
    gl = Image.new('L', (cw, ch), 0)
    ImageDraw.Draw(gl).ellipse([cx - ro * 0.55, cy - ro * 0.75, cx + ro * 0.1, cy - ro * 0.25], fill=90)
    gl = ImageChops.multiply(gl.filter(ImageFilter.GaussianBlur(ro * 0.08)), m)
    card.alpha_composite(Image.merge('RGBA', (Image.new('L', (cw, ch), 255),) * 3 + (gl,)))
    for (sx, sy, ss) in ((0.2, 0.17, 0.085), (0.81, 0.82, 0.07), (0.83, 0.2, 0.045)):
        d.polygon(sparkle_points(cw * sx, ch * sy, cw * ss), fill=gold)
    return card


def place(canvas, card, angle, centre, shadow=True):
    rot = card.rotate(angle, resample=Image.BICUBIC, expand=True)
    x, y = int(centre[0] - rot.width / 2), int(centre[1] - rot.height / 2)
    if shadow:
        a = rot.getchannel('A').filter(ImageFilter.GaussianBlur(S * 0.022)).point(lambda v: v * 0.55)
        sh = Image.merge('RGBA', (Image.new('L', rot.size, 2), Image.new('L', rot.size, 14), Image.new('L', rot.size, 14), a))
        canvas.alpha_composite(sh, (x + int(S * 0.012), y + int(S * 0.026)))
        a2 = rot.getchannel('A').filter(ImageFilter.GaussianBlur(S * 0.004)).point(lambda v: v * 0.5)
        canvas.alpha_composite(Image.merge('RGBA', (Image.new('L', rot.size, 0),) * 3 + (a2,)), (x + int(S * 0.002), y + int(S * 0.006)))
    canvas.alpha_composite(rot, (x, y))


def cards_layer():
    cw = int(S * 0.405)
    ch = int(cw * 4 / 3)
    layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    place(layer, card_back(cw, ch), 13, (S * 0.385, S * 0.48))
    place(layer, card_face(cw, ch), -9, (S * 0.615, S * 0.53))
    return layer


def extent(layer, threshold=8):
    """Largest distance from the canvas centre of any visible pixel."""
    a = layer.getchannel('A').resize((256, 256), Image.BILINEAR)
    px, best = a.load(), 0
    for y in range(256):
        for x in range(256):
            if px[x, y] > threshold:
                for (dx, dy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
                    best = max(best, math.hypot(x + dx - 128, y + dy - 128))
    return best / 256 * S


def main():
    OUT.mkdir(exist_ok=True)
    bg = felt((S, S)).convert('RGBA')
    layer = cards_layer()
    # "any" icons: cards fill most of the square
    full = bg.copy()
    full.alpha_composite(layer)
    full = full.convert('RGB')
    full.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-512.png', optimize=True)
    full.resize((192, 192), Image.LANCZOS).save(OUT / 'icon-192.png', optimize=True)
    full.resize((180, 180), Image.LANCZOS).save(OUT / 'apple-touch-icon.png', optimize=True)
    # maskable: scale the artwork so every visible pixel sits inside the 80% safe-zone circle
    k = min(1.0, (S * 0.4 * 0.97) / extent(layer))
    small = layer.resize((int(S * k), int(S * k)), Image.LANCZOS)
    mask = bg.copy()
    mask.alpha_composite(small, ((S - small.width) // 2, (S - small.height) // 2))
    mask.convert('RGB').resize((512, 512), Image.LANCZOS).save(OUT / 'icon-maskable-512.png', optimize=True)
    print('icons ok (maskable scale %.3f) ->' % k, OUT)


if __name__ == '__main__':
    main()
