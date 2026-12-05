"""Side-view walk rig (v3).

Input : RGBA cut-out of an AI-drawn side-profile (3/4 side) pose of the character
        (see matte.py) - head, hair, torso, skirt, arms and tail come from that art.
Method: body (legs + arms erased) is kept as one layer with secondary motion
        (hair / tail / skirt / ear lag); arms are cut out and swung about the shoulder;
        legs are rebuilt as tapered, textured tubes (colour profiles sampled from the
        original leg art) driven by 2-bone IK with a proper gait (heel strike, passing,
        toe-off, bent knee on the lifted leg); the shoes are cut out of the art and
        rotated with the foot. The stance foot is pinned to the ground (no skating).
Output: 12 frames of 360x512 RGBA (anchor 180,496 = feet ground point) per character.
"""
import math
import os
import sys
import json
import numpy as np
import cv2
from PIL import Image
from scipy import ndimage as ndi
from legmask import hem_line

FW, FH = 360, 512
AX, AY = 180, 496
CHAR_H = 480.0

CFG = {
    'kuro': dict(
        D=120.0,  # ground travel per full cycle (frame px, 480px-tall character)
        leg_w=[(0, 70), (0.45, 62), (0.55, 62), (0.85, 56), (1.0, 50)],
        arm_near=dict(poly=[(405, 566), (440, 570), (458, 592), (456, 640), (452, 690), (430, 735), (405, 752), (396, 770), (392, 786), (385, 812), (372, 822), (350, 820), (335, 800), (333, 775), (335, 745), (342, 715), (362, 672), (375, 640), (385, 600), (395, 575)], pivot=(440, 592)),
        arm_far=dict(poly=[(535, 650), (560, 655), (590, 680), (610, 710), (622, 735), (640, 752), (640, 788), (622, 798), (600, 790), (592, 768), (588, 750), (588, 730), (575, 712), (560, 690), (540, 668)], pivot=(540, 632)),
        near_range=(-10, 38), far_range=(-34, 14),
        fill=((39, 37, 51), (39, 37, 51), 0),
        front=[(545, 560), (562, 620), (570, 680), (590, 730), (605, 780), (615, 810), (625, 840)],
        back=[(425, 560), (412, 600), (405, 640), (398, 700), (385, 755), (345, 770), (318, 800), (298, 835)],
        shoe_lum=48, sock=None, hip_up=48,
    ),
    'yuki': dict(
        D=150.0,
        leg_w=[(0, 66), (0.45, 58), (0.55, 56), (0.85, 52), (1.0, 46)],
        arm_near=dict(poly=[(330, 550), (325, 595), (300, 630), (285, 665), (278, 690), (272, 725), (268, 750), (275, 775), (300, 782), (322, 775), (335, 745), (350, 725), (370, 712), (385, 690), (398, 650), (410, 600), (420, 555), (412, 530), (370, 532)], pivot=(385, 560)),
        arm_far=dict(poly=[(548, 610), (575, 615), (600, 640), (604, 665), (618, 690), (634, 700), (640, 730), (636, 752), (622, 757), (608, 745), (596, 730), (585, 722), (568, 722), (556, 715), (548, 700), (545, 670), (544, 640)], pivot=(555, 605)),
        near_range=(-8, 34), far_range=(-30, 16),
        fill=((247, 238, 238), (40, 48, 80), 694),
        front=[(520, 520), (545, 590), (548, 690), (552, 720), (562, 780), (570, 800), (575, 820)],
        back=[(375, 520), (350, 560), (338, 600), (335, 640), (340, 690), (335, 730), (322, 772), (310, 800)],
        shoe_lum=70, sock=0.62, hip_up=48,
    ),
}


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def premult(a):
    out = a.astype(np.float32).copy()
    out[..., :3] *= out[..., 3:4] / 255.0
    return out


def over(dst, src):
    return src + dst * (1 - src[..., 3:4] / 255.0)


def poly_mask(shape, pts, blur=0):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 255)
    if blur:
        m = cv2.GaussianBlur(m, (0, 0), blur)
    return m.astype(np.float32) / 255.0


class Char:
    def __init__(self, who, path):
        self.who = who
        c = self.cfg = CFG[who]
        img = np.asarray(Image.open(path).convert('RGBA'))
        self.img = img
        self.H, self.W = img.shape[:2]
        hem, skirt = hem_line(img, who)
        xs = np.where(~np.isnan(hem))[0]
        h = hem.copy()
        h[:xs.min()] = hem[xs.min()]
        h[xs.max() + 1:] = hem[xs.max()]
        nn = np.isnan(h)
        h[nn] = np.interp(np.where(nn)[0], np.where(~nn)[0], h[~nn])
        self.hem = h
        self.hem_c = float(np.nanmean(hem[xs.min():xs.max() + 1]))
        self.skirt_x = (xs.min(), xs.max())
        self.hip_x = float((xs.min() + xs.max()) / 2) + (6 if who == 'yuki' else 4)
        self.G = float(np.where(img[..., 3] > 128)[0].max()) + 1
        self.top = float(np.where(img[..., 3] > 128)[0].min())
        self._legs()
        self._arms()
        self._weights()

    # ---------- legs ----------
    def _legs(self):
        img, c = self.img, self.cfg
        yy = np.arange(self.H)[:, None]
        legm = (img[..., 3] > 100) & (yy > self.hem[None, :] + 4) & (yy > 780)
        lab, n = ndi.label(legm)
        sizes = ndi.sum(legm, lab, range(1, n + 1))
        ids = [i + 1 for i in np.argsort(sizes)[::-1][:2]]
        cxs = [ndi.center_of_mass(lab == i)[1] for i in ids]
        far_id, near_id = (ids[0], ids[1]) if cxs[0] < cxs[1] else (ids[1], ids[0])
        self.legs = {}
        allleg = np.zeros(legm.shape, bool)
        for nm, i in (('far', far_id), ('near', near_id)):
            m = lab == i
            allleg |= m
            self.legs[nm] = self._leg_parts(m)
        self.leg_mask = ndi.binary_dilation(allleg, iterations=2)
        self.leg_union = allleg
        # rest geometry from the near leg
        sh = self.legs['near']
        self.ankle_rest_y = float(np.mean([self.legs[k]['ankle'][1] for k in self.legs]))
        self.hip_y0 = self.hem_c - c['hip_up']
        self.Lt = self.ankle_rest_y - self.hip_y0
        self.L1 = self.Lt * 0.5
        self.L2 = self.Lt * 0.5
        self.ankle_h = float(np.mean([self.legs[k]['ankle_h'] for k in self.legs]))

    def _leg_parts(self, m):
        img, c = self.img, self.cfg
        rgb = img[..., :3].astype(int)
        lum = rgb.sum(2) // 3
        dark = m & (lum < c['shoe_lum'])
        ys, xs = np.where(m)
        ymin, ymax = ys.min(), ys.max()
        dark[: int(ymin + 0.55 * (ymax - ymin))] = False
        op = ndi.binary_opening(dark, structure=np.ones((5, 5)), iterations=1)
        lab, n = ndi.label(op)
        sizes = ndi.sum(op, lab, range(1, n + 1))
        shoe = lab == (np.argmax(sizes) + 1)
        shoe = ndi.binary_dilation(shoe, iterations=5) & m
        shoe = ndi.binary_fill_holes(shoe)
        shin = m & ~shoe
        # ankle = where the leg tube meets the shoe
        meet = ndi.binary_dilation(shoe, iterations=6) & shin
        meet &= (np.arange(self.H)[:, None] > ymax - 0.45 * (ymax - ymin))
        ay, ax = np.where(meet)
        ankle = np.array([ax.mean(), ay.mean()])
        # shoe piece (premultiplied RGBA crop)
        piece = premult(img)
        piece[~shoe] = 0
        sy, sx = np.where(shoe)
        x0, x1, y0, y1 = sx.min() - 3, sx.max() + 4, sy.min() - 3, sy.max() + 4
        crop = piece[y0:y1, x0:x1].copy()
        # sole depth for a given foot angle, measured around the ankle pivot
        pts = np.stack([sx - ankle[0], sy - ankle[1]], 1).astype(np.float64)
        ankle_h = pts[:, 1].max()
        # leg texture: centre line + profile across the width on the straight shin
        tex = self._tube_profile(shin, ankle)
        return dict(mask=m, shoe=shoe, shin=shin, ankle=ankle, shoe_crop=crop, shoe_off=(x0, y0), pts=pts, ankle_h=ankle_h, prof=tex)

    def _tube_profile(self, shin, ankle):
        img = self.img
        ys, xs = np.where(shin)
        ymin, ymax = ys.min(), ys.max()
        rows = range(int(ymin + 0.30 * (ymax - ymin)), int(ymin + 0.62 * (ymax - ymin)))
        K = 24
        acc = np.zeros((K, 4)); cnt = 0
        for y in rows:
            xx = np.where(shin[y])[0]
            if len(xx) < 20:
                continue
            x0, x1 = xx.min(), xx.max()
            us = np.linspace(x0 + 0.5, x1 - 0.5, K)
            acc += img[y, us.astype(int)].astype(float); cnt += 1
        prof = acc / max(cnt, 1)
        out = {'main': prof}
        if self.cfg['sock']:
            rows = range(int(ymin + 0.80 * (ymax - ymin)), int(ymin + 0.90 * (ymax - ymin)))
            acc = np.zeros((K, 4)); cnt = 0
            for y in rows:
                xx = np.where(shin[y])[0]
                if len(xx) < 20:
                    continue
                x0, x1 = xx.min(), xx.max()
                us = np.linspace(x0 + 0.5, x1 - 0.5, K)
                acc += img[y, us.astype(int)].astype(float); cnt += 1
            out['sock'] = acc / max(cnt, 1)
        return out

    # ---------- arms ----------
    def _arms(self):
        img = self.img
        base = premult(img)
        base[self.leg_mask] = 0
        self.arms = {}
        for nm in ('near', 'far'):
            a = self.cfg['arm_' + nm]
            m = poly_mask(img.shape, a['poly'])
            m = (m > 0.5) & (img[..., 3] > 10)
            soft = cv2.GaussianBlur(ndi.binary_dilation(m, iterations=1).astype(np.float32), (0, 0), 0.7)
            soft = np.where(m, 1.0, soft)
            piece = base * soft[..., None]
            self.arms[nm] = dict(mask=m, piece=piece, pivot=np.array(a['pivot'], float))
        # inpaint holes left by both arms (+ the legs) in the body
        hole = np.zeros(img.shape[:2], bool)
        for nm in self.arms:
            hole |= ndi.binary_dilation(self.arms[nm]['mask'], iterations=2)
        yy0 = np.arange(self.H)[:, None]
        fc = self.cfg['fill']
        top = np.array(fc[0], np.float32); bot = np.array(fc[1], np.float32)
        wsplit = smooth((yy0 - fc[2]) / 6.0 + 0.5) * np.ones((1, self.W))
        flat = top[None, None] * (1 - wsplit[..., None]) + bot[None, None] * wsplit[..., None]
        filled = flat[..., ::-1]
        body = img.copy()
        body[..., :3] = np.where(hole[..., None], filled[..., ::-1], body[..., :3])
        # where the arm stuck out beyond the torso silhouette the hole becomes transparent
        back = np.array(self.cfg['back'], float)
        yy, xx = np.mgrid[0:self.H, 0:self.W]
        bx = np.interp(yy, back[:, 1], back[:, 0])
        front = np.array(self.cfg['front'], float)
        fx = np.interp(yy, front[:, 1], front[:, 0])
        outside = hole & ((xx < bx) | (xx > fx))
        # keep the arm-edge rows that fall outside the silhouette transparent as well
        body[..., 3] = np.where(outside, 0, body[..., 3])
        body[self.leg_mask] = 0
        lab, n = ndi.label(body[..., 3] > 20)
        sizes = ndi.sum(body[..., 3] > 20, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, v in enumerate(sizes) if v > 400])
        body[..., 3] = np.where(keep, body[..., 3], 0)
        self.body = premult(body)

    def _torso_mask(self, hole):
        """Silhouette that remains after removing the arms: closing of the non-arm body."""
        img = self.img
        sil = img[..., 3] > 128
        rest = sil & ~hole
        rest = ndi.binary_closing(rest, structure=np.ones((3, 3)), iterations=14)
        rest = ndi.binary_opening(rest, structure=np.ones((3, 3)), iterations=6)
        return rest

    # ---------- secondary-motion weights ----------
    def _weights(self):
        H, W = self.H, self.W
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        who = self.who
        hx = self.hip_x
        top = self.top
        if who == 'kuro':
            # hair mass trails behind the head; ends move most
            head_cx = 480
            wy = np.clip((yy - 330) / (700 - 330), 0, 1) ** 1.3 * (yy < 740)
            wx = smooth((head_cx - 60 - xx) / 160)
            self.w_hair = wy * wx
            self.w_tail = smooth((380 - xx) / 90) * smooth((yy - 770) / 40)
            self.w_ear = smooth((330 - yy) / 160) * smooth((top + 150 - yy) / 120 + 0.5)
        else:
            head_cx = 470
            wy = np.clip((yy - 250) / (470 - 250), 0, 1) ** 1.3 * (yy < 500)
            wx = smooth((head_cx - 90 - xx) / 150)
            self.w_hair = wy * wx
            self.w_tail = np.zeros_like(xx)
            self.w_ear = np.zeros_like(xx)
        hem0 = self.hem_c
        waist = hem0 - 110
        self.w_skirt = np.clip((yy - waist) / (hem0 - waist), 0, 1) ** 1.5 * (yy < hem0 + 8)
        self.yy, self.xx = yy, xx

    # ---------- rendering ----------
    def foot_sole(self, leg, psi):
        c, s = math.cos(psi), math.sin(psi)
        pts = leg['pts']
        y = pts[:, 0] * s + pts[:, 1] * c
        return y.max()

    def foot_contact_dx(self, leg, psi):
        c, s = math.cos(psi), math.sin(psi)
        pts = leg['pts']
        x = pts[:, 0] * c - pts[:, 1] * s
        y = pts[:, 0] * s + pts[:, 1] * c
        m = y >= y.max() - 6
        return 0.5 * x[m].mean()

    def draw_leg(self, canvas, nm, hip, ankle, psi, knee_sign=1.0):
        leg = self.legs[nm]
        L1, L2 = self.L1, self.L2
        d = ankle - hip
        dist = np.linalg.norm(d)
        dist_c = float(np.clip(dist, abs(L1 - L2) + 1, (L1 + L2) * 0.9995))
        base = math.atan2(d[1], d[0])
        cosa = (L1 ** 2 + dist_c ** 2 - L2 ** 2) / (2 * L1 * dist_c)
        al = math.acos(float(np.clip(cosa, -1, 1)))
        # knee bends forward (+x): choose the sign that puts the knee on the +x side
        k1 = hip + L1 * np.array([math.cos(base - al), math.sin(base - al)])
        k2 = hip + L1 * np.array([math.cos(base + al), math.sin(base + al)])
        knee = k1 if (k1[0] - hip[0]) * 1.0 > (k2[0] - hip[0]) else k2
        # if both are nearly vertical prefer the one with larger +x
        ank = knee + L2 * (ankle - knee) / max(np.linalg.norm(ankle - knee), 1e-6)
        ank = ankle if dist <= (L1 + L2) * 0.9995 else ank
        self._tube(canvas, leg, hip, knee, ank)
        self._shoe(canvas, leg, ank, psi)
        return knee, ank

    def _tube(self, canvas, leg, hip, knee, ankle):
        c = self.cfg
        # smooth centre line: quadratic bezier through hip -> knee -> ankle (knee as control, rounded)
        n = 90
        t = np.linspace(0, 1, n)[:, None]
        # round the knee a little: pull the control point towards the chord
        mid = (hip + ankle) / 2
        ctrl = mid + (knee - mid) * 1.18
        C = (1 - t) ** 2 * hip + 2 * (1 - t) * t * ctrl + t ** 2 * ankle
        d = np.gradient(C, axis=0)
        d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6
        N = np.stack([-d[:, 1], d[:, 0]], 1)  # left normal (screen coords)
        tt = t[:, 0]
        wk, wv = zip(*c['leg_w'])
        W = np.interp(tt, wk, wv)
        K = 24
        prof = leg['prof']['main'].copy()
        sock = leg['prof'].get('sock')
        sock_f = c['sock']
        # make u run from the back edge to the front edge (profile was sampled left->right in image)
        out = np.zeros(canvas.shape, np.uint8)
        tmp = np.zeros(canvas.shape[:2] + (4,), np.uint8)
        for i in range(n - 1):
            sk = sock is not None and tt[i] > (1 - sock_f * 0.55)
            pr = sock if sk else prof
            for j in range(K):
                u0 = (j / K - 0.5) * 2 * 0.5
                u1 = ((j + 1) / K - 0.5) * 2 * 0.5
                p00 = C[i] + N[i] * u0 * W[i]
                p01 = C[i] + N[i] * u1 * W[i]
                p11 = C[i + 1] + N[i + 1] * u1 * W[i + 1]
                p10 = C[i + 1] + N[i + 1] * u0 * W[i + 1]
                col = tuple(int(v) for v in pr[j][:3])
                q = np.array([p00, p01, p11, p10]).round().astype(np.int32)
                cv2.fillConvexPoly(tmp, q, col + (255,), lineType=cv2.LINE_8)
        # rounded start (hidden under the skirt) and end
        layer = tmp.astype(np.float32)
        layer[..., :3] *= layer[..., 3:4] / 255.0
        canvas[:] = over(canvas, layer)

    def _shoe(self, canvas, leg, ankle, psi):
        crop = leg['shoe_crop']
        x0, y0 = leg['shoe_off']
        piv = leg['ankle'] - np.array([x0, y0])
        piv = piv + np.array([0, 10])  # sink the pivot into the shoe so the tube end is covered
        R = np.array([[math.cos(psi), -math.sin(psi)], [math.sin(psi), math.cos(psi)]])
        M = np.zeros((2, 3), np.float32)
        M[:, :2] = R
        M[:, 2] = (ankle + np.array([0, 10])) - R @ piv
        warped = cv2.warpAffine(crop, M, (canvas.shape[1], canvas.shape[0]), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
        canvas[:] = over(canvas, warped)


def keyframe(p, keys):
    ks = np.array([k[0] for k in keys])
    vs = np.array([k[1] for k in keys])
    return float(np.interp(p, ks, vs))


PSI = [(0, -16), (0.10, -2), (0.15, 0), (0.40, 0), (0.52, 12), (0.60, 24), (0.70, 22), (0.82, 8), (1.0, -16)]


def lift_curve(s):
    return math.sin(math.pi * s ** 0.85)


def render_frame(ch, t, P):
    """t in [0,1): gait phase. Returns native-size premultiplied float canvas + debug."""
    H, W = ch.H, ch.W
    D = P['D_native']
    R = 0.3 * D  # stance foot travels +R .. -R relative to the pelvis
    ps = 0.6
    Lt = ch.Lt
    ah = ch.ankle_h
    drop = P['bob_native']
    hip_h_hi = Lt * 0.985 + ah
    hip_h = hip_h_hi - drop * (1 + math.cos(4 * math.pi * t)) / 2
    G = ch.G
    hip_y = G - hip_h
    hx = ch.hip_x
    layers = {}
    info = {}
    legs_out = {}
    sep = 7
    for nm, off in (('far', 0.5), ('near', 0.0)):
        leg = ch.legs[nm]
        p = (t + off) % 1.0
        psi = math.radians(keyframe(p, PSI))
        hipP = np.array([hx + (sep if nm == 'near' else -sep), hip_y])
        if p < ps:
            xc = R - (p / ps) * 2 * R
            ax_rel = xc - ch.foot_contact_dx(leg, psi)
            ay = G - ch.foot_sole(leg, psi)
            lift = 0
        else:
            s = (p - ps) / (1 - ps)
            psi_e = math.radians(keyframe(ps, PSI))
            psi_s = math.radians(keyframe(0.0, PSI))
            xa = -R - ch.foot_contact_dx(leg, psi_e)
            xb = R - ch.foot_contact_dx(leg, psi_s)
            e = 0.5 - 0.5 * math.cos(math.pi * s)
            ax_rel = xa + (xb - xa) * e
            lift = P['lift'] * lift_curve(s)
            # ankle height follows the foot angle while swinging
            ay = G - ch.foot_sole(leg, psi) - lift
        ankle = np.array([hx + ax_rel, ay])
        legs_out[nm] = (hipP, ankle, psi)
        info[nm] = dict(p=p, x=ax_rel, lift=lift, psi=math.degrees(psi))
    return legs_out, hip_y, info


def secondary(ch, t, P):
    ph = 2 * math.pi * t
    xx, yy = ch.xx, ch.yy
    dx = P['hair_dx'] * math.sin(ph - 1.1) * ch.w_hair
    dy = P['hair_dy'] * math.sin(2 * ph - 1.3) * ch.w_hair
    dx += P['skirt_dx'] * math.sin(ph - 0.7) * ch.w_skirt
    dy += P['skirt_dy'] * math.sin(2 * ph - 0.9) * ch.w_skirt
    if ch.who == 'kuro':
        dy += P['tail_dy'] * math.sin(2 * ph - 1.6) * ch.w_tail
        dx += P['tail_dx'] * math.sin(ph - 1.2) * ch.w_tail
        dy += P['ear_dy'] * math.sin(2 * ph - 1.5) * ch.w_ear
    return dx, dy


def compose(ch, t, P):
    H, W = ch.H, ch.W
    legs, hip_y, info = render_frame(ch, t, P)
    canvas_far = np.zeros((H, W, 4), np.float32)
    canvas_legs = np.zeros((H, W, 4), np.float32)
    for nm in ('far', 'near'):
        hipP, ankle, psi = legs[nm]
        ch.draw_leg(canvas_legs, nm, hipP, ankle, psi)
    # skirt shadow on the legs just below the hem
    yy, xx = ch.yy, ch.xx
    body_dy = hip_y - ch.hip_y0
    hem_y = ch.hem[None, :].repeat(H, 0) + body_dy
    sh = np.clip(1 - np.clip((yy - hem_y - 4) / 34.0, 0, 1), 0, 1) * 0.55
    canvas_legs[..., :3] *= (1 - sh[..., None])
    # body with secondary motion, translated with the pelvis
    dx, dy = secondary(ch, t, P)
    body = cv2.remap(ch.body, (xx - dx).astype(np.float32), (yy - dy).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    lean = math.radians(P['lean'] + P['leanosc'] * math.cos(4 * math.pi * t + math.pi))
    piv = np.array([ch.hip_x, ch.hip_y0])
    Rm = np.array([[math.cos(lean), -math.sin(lean)], [math.sin(lean), math.cos(lean)]])
    M = np.zeros((2, 3), np.float32)
    M[:, :2] = Rm
    sway = P['sway'] * math.sin(2 * math.pi * t)
    M[:, 2] = piv + np.array([sway, body_dy]) - Rm @ piv
    body = cv2.warpAffine(body, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))

    def arm_layer(nm, rel_deg):
        a = ch.arms[nm]
        ang = math.radians(rel_deg)
        # positive = hand swings forward (counter-clockwise on screen) -> cv2 positive angle
        Ra = np.array([[math.cos(-ang), -math.sin(-ang)], [math.sin(-ang), math.cos(-ang)]])
        A3 = np.eye(3); A3[:2, :2] = Ra; A3[:2, 2] = a['pivot'] - Ra @ a['pivot']
        B3 = np.eye(3); B3[:2] = M
        T = (B3 @ A3)[:2]
        return cv2.warpAffine(a['piece'], T.astype(np.float32), (W, H), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))

    # near arm swings opposite to the near leg: near leg forward at t=0 -> near arm back (rel 0)
    n0, n1 = ch.cfg['near_range']
    f0, f1 = ch.cfg['far_range']
    k = (1 - math.cos(2 * math.pi * t)) / 2  # 0 at t=0 -> 1 at t=0.5 (near leg back)
    near_rel = n0 + (n1 - n0) * k
    far_rel = f1 + (f0 - f1) * k
    out = np.zeros((H, W, 4), np.float32)
    out = over(out, arm_layer('far', far_rel))
    out = over(out, canvas_legs)
    out = over(out, body)
    out = over(out, arm_layer('near', near_rel))
    info['arm'] = (near_rel, far_rel)
    return out, info


def to_img(out):
    al = out[..., 3:4]
    rgb = np.where(al > 1, out[..., :3] / np.maximum(al / 255.0, 1e-3), 0)
    return Image.fromarray(np.dstack([rgb, al]).clip(0, 255).astype(np.uint8), 'RGBA')


def finalize(ch, im):
    """native canvas -> 360x512 frame with the feet line at AY and the pelvis centred on AX."""
    f = CHAR_H / (ch.G - ch.top)
    M = np.array([[f, 0, AX - f * ch.hip_x], [0, f, AY - f * ch.G]], np.float32)
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= a[..., 3:4] / 255.0
    out = cv2.warpAffine(a, M, (FW, FH), flags=cv2.INTER_AREA, borderValue=(0, 0, 0, 0))
    return to_img(out), f


def params(ch, f):
    c = ch.cfg
    return dict(
        D_native=c['D'] / f, bob_native=8.0 / f, lift=0.27 * ch.Lt,
        lean=2.5, leanosc=1.0, sway=2.0,
        hair_dx=14, hair_dy=8, skirt_dx=4, skirt_dy=2, tail_dx=10, tail_dy=16, ear_dy=3,
    )


if __name__ == '__main__':
    who = sys.argv[1]
    n = 12
    here = os.path.dirname(os.path.abspath(__file__))
    cut = os.path.join(os.environ.get('WALK_TMP', '/tmp/walk-build'), f'{who}-cut.png')
    outdir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, '..', '..', 'assets', 'sprites-v2', 'frames', who)
    ch = Char(who, cut)
    f = CHAR_H / (ch.G - ch.top)
    P = params(ch, f)
    print(who, 'G', ch.G, 'top', ch.top, 'f', round(f, 4), 'hem', round(ch.hem_c), 'hip', ch.hip_x, ch.hip_y0, 'Lt', round(ch.Lt), 'ankle_h', round(ch.ankle_h))
    frames = []
    for i in range(n):
        out, info = compose(ch, i / n, P)
        fr, _ = finalize(ch, to_img(out))
        frames.append(fr)
        print(i, 'near p=%.2f x=%.0f lift=%.0f psi=%.0f | far p=%.2f x=%.0f lift=%.0f psi=%.0f | arms %.0f %.0f' % (info['near']['p'], info['near']['x'], info['near']['lift'], info['near']['psi'], info['far']['p'], info['far']['x'], info['far']['lift'], info['far']['psi'], *info['arm']))
    os.makedirs(outdir, exist_ok=True)
    for i, fr in enumerate(frames):
        fr.save(os.path.join(outdir, f'{who}-walk-{i + 1}.png'), optimize=True)
    sh = Image.new('RGBA', (6 * FW, 2 * FH), (110, 110, 140, 255))
    for i, fr in enumerate(frames):
        sh.alpha_composite(fr, ((i % 6) * FW, (i // 6) * FH))
    sh.convert('RGB').save(os.path.join(os.environ.get('WALK_TMP', '/tmp/walk-build'), f'{who}-sheet.png'))
