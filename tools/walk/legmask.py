import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def hem_line(img, who):
    """Per-column y of the skirt hem (first row below the skirt). Returns array len W (nan where none)."""
    a = img[..., 3] > 128
    rgb = img[..., :3].astype(int)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    H, W = a.shape
    if who == 'yuki':
        skirt = a & (b - r > 25) & ((r + g + b) < 330) & (np.arange(H)[:, None] > 700)
    else:
        mn = rgb.min(2)
        skirt = a & (mn > 170) & (np.abs(r - b) < 40) & (np.arange(H)[:, None] > 800)
    skirt = ndi.binary_opening(skirt, iterations=1)
    hem = np.full(W, np.nan)
    for x in range(W):
        ys = np.where(skirt[:, x])[0]
        if len(ys):
            hem[x] = ys.max()
    return hem, skirt
