"""Chroma-key the AI-generated side-view reference (flat green) into a clean RGBA cut-out."""
import sys
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi


LENS = None


def lens_zone(cx, cy):
    return LENS is not None and LENS[0] <= cx <= LENS[2] and LENS[1] <= cy <= LENS[3]


def matte(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    d = g - np.maximum(r, b)
    # background: strongly green; subject: not
    a = np.clip((70 - d) / 45.0, 0, 1)
    # keep only the largest connected foreground blob (drop speckles), fill holes
    fg = a > 0.5
    lab, n = ndi.label(fg)
    sizes = ndi.sum(fg, lab, range(1, n + 1))
    keep = lab == (np.argmax(sizes) + 1)
    filled = ndi.binary_fill_holes(keep)
    holes = filled & ~keep
    a = np.where(ndi.binary_dilation(keep, iterations=2), a, 0)
    a = np.where(keep, np.maximum(a, 1.0), a)
    hl, hn = ndi.label(holes)
    lens = np.zeros_like(keep)
    for i in range(1, hn + 1):
        m = hl == i
        cy, cx = ndi.center_of_mass(m)
        if m.sum() > 40 and lens_zone(cx, cy):
            lens |= m
    other = holes & ~lens
    other_d = ndi.binary_dilation(other, iterations=3)
    # despill: clamp green to the other channels near the edge
    spill = np.clip(g - np.maximum(r, b) + 4, 0, None)
    edge = ndi.binary_dilation(~ndi.binary_erosion(keep, iterations=3), iterations=1) & ndi.binary_dilation(keep, iterations=3)
    g2 = np.where(edge | (a < 1), np.minimum(g, np.maximum(r, b) + 2), g)
    rgb = np.dstack([r, g2, b])
    if other.any():
        ring = ndi.binary_dilation(other, iterations=6) & ~ndi.binary_dilation(other, iterations=2) & keep
        col = rgb[ring].mean(0)
        od = ndi.binary_dilation(other, iterations=2)
        rgb = np.where(od[..., None], col, rgb)
        a = np.where(od, 1.0, a)
    if lens.any():
        lm = ndi.binary_closing(ndi.binary_dilation(lens, iterations=2), iterations=3)
        soft = ndi.gaussian_filter(lm.astype(np.float32), 1.3)
        la = np.clip(soft, 0, 1) * 0.45
        rgb = np.where(lm[..., None], np.array([224, 238, 252], np.float32), rgb)
        a = np.where(lm, la, a)
    out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


if __name__ == '__main__':
    if len(sys.argv) > 3:
        LENS = tuple(float(v) for v in sys.argv[3].split(','))
    matte(sys.argv[1]).save(sys.argv[2])
