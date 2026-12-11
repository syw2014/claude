#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""竖屏数学讲解视频生成器 —— “鸡兔同笼 / 假设法”标准模板。

一份 config.json 即可生成一条 1080x1920、24fps、带 TTS 旁白与 BGM 的成片。
默认示例：35 个头、94 只脚（鸡 23、兔 12），挑战题 20 个头、56 只脚。

用法：
    python3 make_episode.py --config config.example.json
    python3 make_episode.py --config config.example.json --stills   # 只出静帧检查
    python3 make_episode.py --config my.json --workdir work2 --outdir out2

依赖：
    ffmpeg / ffprobe、python3-cairo、numpy、Pillow（可选，仅裁图）、edge-tts
    Noto Sans CJK SC 字体（或修改 FONT 常量）
"""
import argparse
import hashlib
import json
import math
import os
import random
import subprocess
import sys
import wave

import numpy as np
import cairo

import bgm

ROOT = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920
FPS = 24
FIELD_TOP = 210
PAPER_TOP = 1060
FONT = 'Noto Sans CJK SC'

# ---------------------------------------------------------------- colors
def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def rgba(h, a=1.0):
    r, g, b = rgb(h)
    return (r, g, b, a)


SKY1, SKY2 = '#D9F2FF', '#BFE4F8'
FIELD = '#D8E8C6'
PAPER = '#FBF8F1'
GRID = '#E9E1D2'
PURPLE = '#4B2FC9'
PURPLE_LT = '#E9E2FB'
PURPLE_TXT = '#5A3FD6'
NAVY = '#2E3D57'
ORANGE = '#E97A5C'
ORANGE_DK = '#D96A4D'
YELLOW = '#FFE8A3'
BLUE = '#2E6FE3'
RED = '#D94B4B'
GREEN = '#2F8F5B'
INK = '#22242A'
GRAY = '#9B968C'

STAGES = ['读题', '假设', '找差', '替换', '验证', '挑战']
HEAD_PILL = ['鸡兔同笼', '假设', '找差', '替换', '验证', '考考你']
BOT_PILL = ['读题', '假设法', '比一比', '换一换', '验证', '考考你']

# ---------------------------------------------------------------- text
_tw_cache = {}
_wrap_cache = {}


def set_font(c, size, bold=True):
    c.select_font_face(FONT, cairo.FONT_SLANT_NORMAL,
                       cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)


def tw(c, s, size, bold=True):
    key = (s, size, bold)
    if key in _tw_cache:
        return _tw_cache[key]
    set_font(c, size, bold)
    w = c.text_extents(s).x_advance
    _tw_cache[key] = w
    return w


def draw_text(c, s, x, y, size, color, align='left', mode='top', bold=True, alpha=1.0):
    set_font(c, size, bold)
    fe = c.font_extents()
    asc, desc = fe[0], fe[1]
    w = c.text_extents(s).x_advance
    if align == 'center':
        x -= w / 2.0
    elif align == 'right':
        x -= w
    if mode == 'top':
        by = y + asc
    elif mode == 'middle':
        by = y + (asc - desc) / 2.0
    else:
        by = y
    if len(color) == 4:
        c.set_source_rgba(color[0], color[1], color[2], color[3] * alpha)
    else:
        c.set_source_rgba(color[0], color[1], color[2], alpha)
    c.move_to(x, by)
    c.show_text(s)


def wrap_text(c, s, maxw, size, bold=True):
    key = (s, maxw, size, bold)
    if key in _wrap_cache:
        return _wrap_cache[key]
    set_font(c, size, bold)
    lines, cur = [], ''
    # tokenize: keep digit runs together so numbers are never split across lines
    tokens, buf = [], ''
    for ch in s:
        if ch.isdigit():
            buf += ch
        else:
            if buf:
                tokens.append(buf)
                buf = ''
            tokens.append(ch)
    if buf:
        tokens.append(buf)
    for tok in tokens:
        if tok == '\n':
            lines.append(cur)
            cur = ''
            continue
        if cur and c.text_extents(cur + tok).x_advance > maxw:
            lines.append(cur)
            cur = tok
        else:
            cur += tok
    if cur:
        lines.append(cur)
    _wrap_cache[key] = lines
    return lines


# ---------------------------------------------------------------- shapes
def rrect(c, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    c.close_path()


def fill_rrect(c, x, y, w, h, r, color, alpha=1.0):
    rrect(c, x, y, w, h, r)
    c.set_source_rgba(color[0], color[1], color[2], alpha if len(color) == 3 else color[3] * alpha)
    c.fill()


def stroke_rrect(c, x, y, w, h, r, color, lw, alpha=1.0):
    rrect(c, x, y, w, h, r)
    c.set_line_width(lw)
    if len(color) == 4:
        c.set_source_rgba(color[0], color[1], color[2], color[3] * alpha)
    else:
        c.set_source_rgba(color[0], color[1], color[2], alpha)
    c.stroke()


def ellipse_path(c, cx, cy, rx, ry):
    c.new_sub_path()
    c.save()
    c.translate(cx, cy)
    c.scale(rx, ry)
    c.arc(0, 0, 1, 0, 2 * math.pi)
    c.restore()


def ellipse(c, cx, cy, rx, ry, fill=None, stroke=None, lw=0):
    ellipse_path(c, cx, cy, rx, ry)
    if fill is not None:
        c.set_source_rgba(*fill)
        if stroke is None:
            c.fill()
        else:
            c.fill_preserve()
    if stroke is not None:
        c.set_line_width(lw)
        c.set_source_rgba(*stroke)
        c.stroke()


def sticker_ellipse(c, cx, cy, rx, ry, fill, outline='#FFFFFF', ow=10):
    ellipse_path(c, cx, cy, rx + ow / 2, ry + ow / 2)
    c.set_source_rgb(*rgb(outline))
    c.fill()
    ellipse_path(c, cx, cy, rx, ry)
    c.set_source_rgb(*rgb(fill))
    c.fill()


def check_icon(c, cx, cy, r=18, color='#2F8F5B'):
    c.set_line_width(r * 0.38)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.set_source_rgb(*rgb(color))
    c.move_to(cx - r * 0.55, cy + r * 0.02)
    c.line_to(cx - r * 0.12, cy + r * 0.45)
    c.line_to(cx + r * 0.62, cy - r * 0.42)
    c.stroke()


def star(c, cx, cy, r, color='#F6B93B', alpha=1.0):
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.42
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.close_path()
    c.set_source_rgba(*rgb(color), alpha)
    c.fill()


# ---------------------------------------------------------------- easing
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_out_back(x):
    x = clamp(x)
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


def pop(t, t0, dur=0.35):
    p = clamp((t - t0) / dur)
    return ease_out_back(p), clamp(p * 2.2)


# ---------------------------------------------------------------- sprites
def _sprite(drawfn, S=320):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S)
    c = cairo.Context(surf)
    drawfn(c, S)
    surf.flush()
    return surf


def chicken_draw(c, S):
    u = S / 320.0
    c.save()
    c.scale(u, u)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_width(9)
    c.set_source_rgb(*rgb('#E8892E'))
    for x0, x1 in ((132, 122), (178, 186)):
        c.move_to(x0, 232)
        c.line_to(x1, 284)
        c.stroke()
        c.move_to(x1, 284)
        c.line_to(x1 - 14, 292)
        c.stroke()
        c.move_to(x1, 284)
        c.line_to(x1 + 14, 292)
        c.stroke()
    for ang, rx, ry in ((-0.5, 34, 16), (-0.85, 30, 14), (-0.2, 28, 13)):
        c.save()
        c.translate(78, 186)
        c.rotate(ang)
        ellipse(c, 0, 0, rx, ry, fill=rgba('#FFFFFF'), stroke=rgba('#FFFFFF'), lw=12)
        ellipse(c, 0, 0, rx, ry, fill=rgba('#FFF6E3'))
        c.restore()
    sticker_ellipse(c, 158, 192, 84, 64, '#FFF6E3', '#FFFFFF', 16)
    sticker_ellipse(c, 176, 112, 54, 52, '#FFF6E3', '#FFFFFF', 16)
    ellipse(c, 138, 198, 40, 28, fill=rgba('#F7E2AE'))
    ellipse(c, 138, 198, 40, 28, stroke=rgba('#E8CF98'), lw=3)
    for dx, dy, r in ((-24, -48, 15), (0, -58, 17), (24, -48, 14)):
        sticker_ellipse(c, 176 + dx, 112 + dy, r, r, '#E85A5A', '#FFFFFF', 8)
    c.move_to(224, 108)
    c.line_to(262, 120)
    c.line_to(224, 134)
    c.close_path()
    c.set_source_rgb(*rgb('#F2A03D'))
    c.fill_preserve()
    c.set_line_width(6)
    c.set_source_rgb(1, 1, 1)
    c.stroke()
    ellipse(c, 198, 100, 8, 9, fill=rgba('#2B2B2B'))
    ellipse(c, 201, 97, 2.6, 2.6, fill=rgba('#FFFFFF'))
    ellipse(c, 205, 132, 9, 6, fill=rgba('#F6C2B8', 0.8))
    c.restore()


def rabbit_draw(c, S):
    u = S / 320.0
    c.save()
    c.scale(u, u)
    for ex, ang in ((140, -0.22), (196, 0.20)):
        c.save()
        c.translate(ex, 88)
        c.rotate(ang)
        rrect(c, -17, -76, 34, 138, 17)
        c.set_line_width(16)
        c.set_source_rgb(1, 1, 1)
        c.stroke_preserve()
        c.set_source_rgb(*rgb('#F4EFE7'))
        c.fill()
        rrect(c, -8, -66, 16, 108, 8)
        c.set_source_rgb(*rgb('#F6C9CE'))
        c.fill()
        c.restore()
    sticker_ellipse(c, 160, 224, 78, 58, '#F4EFE7', '#FFFFFF', 16)
    sticker_ellipse(c, 160, 152, 58, 54, '#F4EFE7', '#FFFFFF', 16)
    ellipse(c, 130, 274, 24, 14, fill=rgba('#EDE5D8'))
    ellipse(c, 190, 274, 24, 14, fill=rgba('#EDE5D8'))
    ellipse(c, 142, 146, 7, 8, fill=rgba('#2B2B2B'))
    ellipse(c, 178, 146, 7, 8, fill=rgba('#2B2B2B'))
    ellipse(c, 145, 143, 2.3, 2.3, fill=rgba('#FFFFFF'))
    ellipse(c, 181, 143, 2.3, 2.3, fill=rgba('#FFFFFF'))
    c.move_to(160, 162)
    c.line_to(151, 172)
    c.line_to(169, 172)
    c.close_path()
    c.set_source_rgb(*rgb('#E88A9A'))
    c.fill()
    c.set_line_width(2.4)
    c.set_source_rgba(*rgba('#C9BFB2'))
    for dy in (-2, 4):
        c.move_to(130, 168 + dy)
        c.line_to(104, 162 + dy)
        c.stroke()
        c.move_to(190, 168 + dy)
        c.line_to(216, 162 + dy)
        c.stroke()
    ellipse(c, 122, 168, 8, 6, fill=rgba('#F6C9CE', 0.85))
    ellipse(c, 198, 168, 8, 6, fill=rgba('#F6C9CE', 0.85))
    c.restore()


CHICK = _sprite(chicken_draw)
RABBIT = _sprite(rabbit_draw)


def draw_sprite(c, spr, cx, cy, size, alpha=1.0, sx=1.0, sy=1.0):
    sw = spr.get_width()
    c.save()
    c.translate(cx, cy)
    c.scale(size / sw * sx, size / sw * sy)
    c.set_source_surface(spr, -sw / 2, -sw / 2)
    c.paint_with_alpha(alpha)
    c.restore()


# ---------------------------------------------------------------- background
def _cloud(c, cx, cy, s):
    for dx, dy, r in ((-34, 0, 26), (0, -12, 34), (36, 2, 24), (0, 10, 30)):
        ellipse(c, cx + dx * s, cy + dy * s, r * s, r * 0.74 * s, fill=rgba('#FFFFFF', 0.72))


def make_bg():
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    c = cairo.Context(surf)
    g = cairo.LinearGradient(0, 0, 0, FIELD_TOP)
    g.add_color_stop_rgb(0, *rgb(SKY1))
    g.add_color_stop_rgb(1, *rgb(SKY2))
    c.set_source(g)
    c.rectangle(0, 0, W, FIELD_TOP)
    c.fill()
    _cloud(c, 120, 66, 1.0)
    _cloud(c, 330, 34, 0.7)
    _cloud(c, 700, 58, 0.85)
    _cloud(c, 1010, 26, 0.6)
    c.set_source_rgb(*rgb(FIELD))
    c.rectangle(0, FIELD_TOP, W, PAPER_TOP - FIELD_TOP)
    c.fill()
    for x in range(-20, W, 26):
        c.set_source_rgba(1, 1, 1, 0.07)
        c.rectangle(x, FIELD_TOP, 13, PAPER_TOP - FIELD_TOP)
        c.fill()
    rng = random.Random(42)
    c.set_line_width(3)
    for _ in range(80):
        x = rng.uniform(14, W - 40)
        y = rng.uniform(FIELD_TOP + 18, PAPER_TOP - 14)
        c.set_source_rgba(1, 1, 1, 0.22)
        c.move_to(x, y)
        c.line_to(x + 10, y - 15)
        c.stroke()
    c.set_source_rgb(*rgb(PAPER))
    c.rectangle(0, PAPER_TOP, W, H - PAPER_TOP)
    c.fill()
    c.set_source_rgba(*rgb(GRID), 0.72)
    c.set_line_width(1.3)
    for x in range(0, W + 1, 54):
        c.move_to(x, PAPER_TOP)
        c.line_to(x, H)
        c.stroke()
    for y in range(PAPER_TOP, H + 1, 54):
        c.move_to(0, y)
        c.line_to(W, y)
        c.stroke()
    c.set_source_rgba(*rgb('#D9D2C2'), 0.9)
    c.set_line_width(2)
    c.move_to(0, PAPER_TOP)
    c.line_to(W, PAPER_TOP)
    c.stroke()
    c.set_source_rgba(0, 0, 0, 0.05)
    c.rectangle(0, PAPER_TOP + 2, W, 8)
    c.fill()
    surf.flush()
    return surf


BG = make_bg()

# ---------------------------------------------------------------- content state
CFG = {}
HEADS = FEET = 0
A_FEET = DIFF = RABBITS = CHICKENS = C_FEET = R_FEET = 0
CH_HEADS = CH_FEET = CH_A = CH_DIFF = CH_RABBITS = CH_CHICKENS = 0
BRAND = '思维小课堂'
HEAD_SUB = []
BUBBLE = []
BUBBLE6_MID = ''
BUBBLE6_ANS = ''
RV = {}
REPLACE_ORDER = []
FLIP_START = 1.4
FLIP_INT = 0.7
GCOLS = GROWS = 0
GX0 = GDX = GY0 = GDY = GICON = 0


def cn(n):
    digits = '零一二三四五六七八九'
    if n < 0:
        return '负' + cn(-n)
    if n < 10:
        return digits[n]
    if n < 20:
        return '十' + (digits[n % 10] if n % 10 else '')
    if n < 100:
        return digits[n // 10] + '十' + (digits[n % 10] if n % 10 else '')
    return str(n)


def best_grid(n, w, h, max_icon=96):
    best = None
    for cols in range(2, 10):
        rows = math.ceil(n / cols)
        if cols * (rows - 1) >= n:
            continue
        icon = min(w / cols, h / rows)
        if best is None or icon > best[2]:
            best = (cols, rows, icon)
    cols, rows, cell = best
    return cols, rows, w / cols, h / rows, min(cell * 0.74, max_icon)


def init_content(cfg):
    global CFG, HEADS, FEET, A_FEET, DIFF, RABBITS, CHICKENS, C_FEET, R_FEET
    global CH_HEADS, CH_FEET, CH_A, CH_DIFF, CH_RABBITS, CHICKENS, CH_CHICKENS
    global BRAND, HEAD_SUB, BUBBLE, BUBBLE6_MID, BUBBLE6_ANS, BUBBLE6_ANS
    global REPLACE_ORDER, FLIP_START, FLIP_INT
    global GCOLS, GROWS, GX0, GDX, GY0, GDY, GICON
    CFG = cfg
    HEADS = int(cfg['problem']['heads'])
    FEET = int(cfg['problem']['feet'])
    A_FEET = HEADS * 2
    DIFF = FEET - A_FEET
    if not (0 < DIFF < 2 * HEADS) or DIFF % 2:
        raise ValueError(f'题目不成立：heads={HEADS}, feet={FEET}；需满足 2H < F < 4H 且 F−2H 为偶数')
    RABBITS = DIFF // 2
    CHICKENS = HEADS - RABBITS
    C_FEET = CHICKENS * 2
    R_FEET = RABBITS * 4
    CH_HEADS = int(cfg['challenge']['heads'])
    CH_FEET = int(cfg['challenge']['feet'])
    CH_A = CH_HEADS * 2
    CH_DIFF = CH_FEET - CH_A
    if not (0 < CH_DIFF < 2 * CH_HEADS) or CH_DIFF % 2:
        raise ValueError(f'挑战题不成立：heads={CH_HEADS}, feet={CH_FEET}')
    CH_RABBITS = CH_DIFF // 2
    CH_CHICKENS = CH_HEADS - CH_RABBITS
    BRAND = cfg.get('brand', '思维小课堂')
    HEAD_SUB = [
        f'{HEADS} 个头 · {FEET} 只脚',
        '假设全是鸡',
        f'{FEET} − {A_FEET} = {DIFF} 只脚',
        '鸡换兔：每只多 2 只脚',
        f'{C_FEET} + {R_FEET} = {FEET} 只脚',
        f'{CH_HEADS} 个头 · {CH_FEET} 只脚',
    ]
    BUBBLE = [
        f'{HEADS} 个头，{FEET} 只脚，鸡和兔各有几只？',
        f'先假设 {HEADS} 只全是鸡，每只 2 只脚，一共 {A_FEET} 只脚。',
        f'实际 {FEET} 只脚，比假设多 {DIFF} 只，因为笼子里还有兔子。',
        f'每换一只兔多 2 只脚，{DIFF} 只脚正好换 {RABBITS} 只兔子。',
        f'{CHICKENS} 只鸡 {C_FEET} 只脚，{RABBITS} 只兔 {R_FEET} 只脚，{C_FEET} + {R_FEET} = {FEET}。',
        f'先想一想：{CH_HEADS} 个头，{CH_FEET} 只脚，鸡和兔各几只？',
    ]
    BUBBLE6_MID = '用同样的方法算一算：先假设全是鸡。'
    BUBBLE6_ANS = f'答案：鸡 {CH_CHICKENS} 只，兔 {CH_RABBITS} 只。你算对了吗？'
    rng = random.Random(7)
    order = list(range(HEADS))
    rng.shuffle(order)
    REPLACE_ORDER = order[:RABBITS]
    FLIP_START = 1.4
    FLIP_INT = min(0.7, 8.8 / max(1, RABBITS))
    GCOLS, GROWS, GDX, GDY, GICON = best_grid(HEADS, 780, 590, 96)
    GX0 = 150 + GDX / 2
    GY0 = 365 + GDY / 2


# ---------------------------------------------------------------- widgets
def chip(c, cx, cy, text, color, size=28, padx=22, h=50, alpha=1.0, scale=1.0, bg='#FFFFFF'):
    w = tw(c, text, size) + padx * 2
    c.save()
    c.translate(cx, cy)
    c.scale(scale, scale)
    fill_rrect(c, -w / 2, -h / 2 + 4, w, h, h / 2, rgba('#000000', 0.10 * alpha))
    fill_rrect(c, -w / 2, -h / 2, w, h, h / 2, rgba(bg, alpha))
    stroke_rrect(c, -w / 2, -h / 2, w, h, h / 2, rgba(color, alpha), 3)
    draw_text(c, text, 0, 0, size, rgb(color), align='center', mode='middle', alpha=alpha)
    c.restore()


def draw_pen(c, w=860, h=724, x=110, y=272, r=78):
    stroke_rrect(c, x - 16, y - 16, w + 32, h + 32, r + 16, rgba('#FFFFFF'), 30)
    stroke_rrect(c, x, y, w, h, r, rgba(ORANGE), 42)
    fill_rrect(c, x + 24, y + 24, w - 48, h - 48, r - 20, rgba('#FFFFFF', 0.10))
    c.save()
    c.set_dash([16, 12])
    stroke_rrect(c, x + 31, y + 31, w - 62, h - 62, r - 22, rgba('#FFFFFF', 0.95), 4)
    c.restore()


def draw_header(c, idx, tl):
    label = HEAD_PILL[idx]
    size = 42
    w = tw(c, label, size) + 52
    fill_rrect(c, 56, 76, w, 62, 16, rgba('#000000', 0.12))
    fill_rrect(c, 52, 70, w, 62, 16, rgba(PURPLE))
    draw_text(c, label, 52 + w / 2, 70 + 31, size, rgb('#FFD94A'), align='center', mode='middle')
    draw_text(c, HEAD_SUB[idx], 56, 150, 33, rgb(INK), alpha=1.0)
    # --- stopwatch (matches reference: big minute number inside, red arc) ---
    cx, cy, r = 962, 120, 60
    fill_rrect(c, cx - 14, cy - r - 14, 28, 14, 4, rgba('#2E3D57'))
    fill_rrect(c, cx - r, cy - r + 5, r * 2, r * 2, r, rgba('#000000', 0.10))
    ellipse(c, cx, cy, r, r, fill=rgba('#FFFFFF'), stroke=rgba('#2E3D57'), lw=5)
    span = min((idx + 1) / 5.0, 1.0) * math.pi * 1.5
    c.set_line_width(7)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgb(*rgb('#D94B4B'))
    c.arc(cx, cy, r - 5, -math.pi / 2, -math.pi / 2 + span)
    c.stroke()
    if idx >= 5:
        draw_text(c, '?', cx, cy - 4, 52, rgb('#D94B4B'), align='center', mode='middle')
    else:
        draw_text(c, str(idx + 1), cx, cy - 10, 46, rgb('#D94B4B'), align='center', mode='middle')
        draw_text(c, '分钟', cx, cy + 26, 20, rgb('#2E3D57'), align='center', mode='middle')
    pw = tw(c, '动画已加速', 19) + 26
    fill_rrect(c, cx - pw / 2, cy + r + 8, pw, 30, 15, rgba('#FFFFFF', 0.85))
    draw_text(c, '动画已加速', cx, cy + r + 24, 19, rgb(GRAY), align='center', mode='middle')


def draw_progress(c, idx, tl):
    xs = [48 + i * (752 / 5) for i in range(6)]
    y = 1692
    c.set_line_width(6)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgba(*rgb('#DCD7CD'))
    c.move_to(xs[0], y)
    c.line_to(xs[-1], y)
    c.stroke()
    if idx > 0:
        c.set_source_rgb(*rgb('#6B57D9'))
        c.move_to(xs[0], y)
        c.line_to(xs[idx], y)
        c.stroke()
    for i, x in enumerate(xs):
        if i < idx:
            ellipse(c, x, y, 7, 7, fill=rgba('#6B57D9'))
        elif i > idx:
            ellipse(c, x, y, 7, 7, fill=rgba('#FFFFFF'), stroke=rgba('#C9C3B7'), lw=2.5)
        color = PURPLE_TXT if i == idx else (BLUE if i < idx else '#B9B4AA')
        draw_text(c, STAGES[i], x, y + 26, 21, rgb(color), align='center', mode='top', bold=(i == idx))
    x = xs[idx]
    r = 11 + 2 * math.sin(clamp(tl / 0.5) * math.pi * 0.5)
    ellipse(c, x, y, r + 4, r + 4, fill=rgba('#FFFFFF'))
    ellipse(c, x, y, r, r, fill=rgba('#D94B4B'))
    ellipse(c, x - r * 0.3, y - r * 0.35, r * 0.22, r * 0.22, fill=rgba('#FFFFFF', 0.7))


def draw_badge(c):
    cx, cy, r = 936, 1740, 84
    fill_rrect(c, cx - r, cy - r + 6, r * 2, r * 2, r, rgba('#000000', 0.12))
    ellipse(c, cx, cy, r, r, fill=rgba('#FFFFFF'), stroke=rgba('#1E7A46'), lw=9)
    ellipse(c, cx, cy, r - 11, r - 11, fill=rgba('#F3FBF4'))
    draw_sprite(c, CHICK, cx - 26, cy - 14, 78)
    draw_sprite(c, RABBIT, cx + 30, cy - 16, 76)
    fill_rrect(c, cx - 64, cy + 38, 128, 34, 17, rgba('#1E7A46'))
    draw_text(c, BRAND, cx, cy + 55, 19, rgb('#FFFFFF'), align='center', mode='middle')


def draw_pill_bottom(c, text, y=1122):
    size = 38
    w = tw(c, text, size) + 66
    fill_rrect(c, W / 2 - w / 2, y - 29 + 4, w, 58, 22, rgba('#000000', 0.08))
    fill_rrect(c, W / 2 - w / 2, y - 29, w, 58, 22, rgba(PURPLE_LT))
    draw_text(c, text, W / 2, y, size, rgb(PURPLE_TXT), align='center', mode='middle')


def formula_line(c, segments, cy, size=54, t=99, t0=0, alpha=1.0):
    p = clamp((t - t0) / 0.3)
    if p <= 0:
        return
    a = alpha * ease_out(p)
    dy = (1 - ease_out(p)) * 16
    widths = [tw(c, seg[0], size) for seg in segments]
    total = sum(widths)
    x = W / 2 - total / 2
    for seg, wdt in zip(segments, widths):
        txt, color = seg[0], seg[1]
        hl = seg[2] if len(seg) > 2 else False
        if hl and p > 0.35:
            fill_rrect(c, x - 11, cy + dy - 4, wdt + 22, size * 1.14, 13,
                       rgba(YELLOW, a * clamp((p - 0.35) / 0.6)))
        draw_text(c, txt, x, cy + dy, size, rgb(color), alpha=a)
        x += wdt


def draw_bubble(c, text, y=1448, alpha=1.0, size=44):
    lines = wrap_text(c, text, 852, size)
    lh = 58
    h = 34 + len(lines) * lh + 30
    if h > 200:  # keep clear of the progress bar for long captions
        y -= (h - 200)
        h = 200
    x = 80
    w = 920
    fill_rrect(c, x, y + 5, w, h, 26, rgba('#000000', 0.10 * alpha))
    fill_rrect(c, x, y, w, h, 26, rgba(NAVY, alpha))
    for i, line in enumerate(lines):
        draw_text(c, line, W / 2, y + 28 + i * lh, size, rgb('#FFFFFF'), align='center', mode='top', alpha=alpha)


# ---------------------------------------------------------------- scenes
def qbubble(c, cx, cy, r, alpha=1.0, scale=1.0):
    c.save()
    c.translate(cx, cy)
    c.scale(scale, scale)
    fill_rrect(c, -r, -r + 6, r * 2, r * 2, r, rgba('#000000', 0.10 * alpha))
    ellipse(c, 0, 0, r, r, fill=rgba('#FFFFFF', alpha), stroke=rgba('#D9D3C6', alpha), lw=3)
    draw_text(c, '?', 0, 4, r * 1.05, rgb(PURPLE_TXT), align='center', mode='middle', alpha=alpha)
    c.restore()


def draw_scene_intro(c, t):
    animals = [('c', 250, 430), ('c', 390, 570), ('c', 235, 725),
               ('r', 720, 430), ('r', 815, 590), ('r', 675, 760)]
    for i, (kind, x, y) in enumerate(animals):
        bob = math.sin(t * 2.1 + i * 1.2) * 5
        draw_sprite(c, CHICK if kind == 'c' else RABBIT, x, y + bob, 152)
    a1 = ease_out(clamp((t - 1.0) / 0.4))
    a2 = ease_out(clamp((t - 1.9) / 0.4))
    chip(c, 235, 330, f'{HEADS} 个头', BLUE, size=30, h=56, alpha=a1, scale=0.6 + 0.4 * a1)
    chip(c, 820, 330, f'{FEET} 只脚', RED, size=30, h=56, alpha=a2, scale=0.6 + 0.4 * a2)
    qa = ease_out(clamp((t - 3.0) / 0.5))
    qbubble(c, 540, 610, 66, alpha=qa, scale=0.7 + 0.3 * qa)
    for i, (bx, by) in enumerate([(420, 380), (660, 520), (540, 820)]):
        a = qa * (0.55 + 0.25 * math.sin(t * 2 + i))
        draw_text(c, '?', bx, by, 54, rgb(PURPLE_TXT), align='center', mode='middle', alpha=a)


def draw_grid(c, t, mode='chick', rep_times=None):
    for i in range(HEADS):
        col, row = i % GCOLS, i // GCOLS
        x = GX0 + col * GDX
        y = GY0 + row * GDY
        if mode == 'chick':
            sc, al = pop(t, 0.25 + i * 0.035, 0.25)
            draw_sprite(c, CHICK, x, y + math.sin(t * 2 + i) * 2.5, GICON, alpha=al, sx=sc, sy=sc)
        else:
            rt = rep_times.get(i)
            if rt is None:
                draw_sprite(c, CHICK, x, y, GICON)
            else:
                d = t - rt
                if d < -0.22:
                    draw_sprite(c, CHICK, x, y, GICON)
                elif d < 0.22:
                    sx = abs(math.cos(d / 0.22 * math.pi / 2))
                    draw_sprite(c, CHICK if d < 0 else RABBIT, x, y, GICON, sx=max(sx, 0.05))
                    ellipse(c, x, y, GICON * 0.55, GICON * 0.55,
                            fill=rgba('#FFFFFF', 0.25 * (1 - abs(d) / 0.22)))
                else:
                    draw_sprite(c, RABBIT, x, y, GICON)


def draw_scene_assume(c, t):
    draw_grid(c, t, 'chick')
    a1 = ease_out(clamp((t - 1.4) / 0.4))
    a2 = ease_out(clamp((t - RV['c2_hl']) / 0.4))
    chip(c, 240, 322, f'{HEADS} 只鸡', BLUE, size=27, h=50, alpha=a1, scale=0.7 + 0.3 * a1)
    chip(c, 842, 322, f'{A_FEET} 只脚', PURPLE_TXT, size=27, h=50, alpha=a2, scale=0.7 + 0.3 * a2)


def bar(c, x, ybase, width, height, color, num, caption, t, t0):
    p = ease_out(clamp((t - t0) / 0.8))
    hgt = height * p
    if hgt > 2:
        fill_rrect(c, x, ybase - hgt, width, hgt, 18, rgba(color))
        fill_rrect(c, x + 10, ybase - hgt + 10, width - 20, max(hgt - 20, 0), 12, rgba('#FFFFFF', 0.16))
    draw_text(c, num, x + width / 2, ybase - height - 48, 54, rgb(INK), align='center', mode='top', alpha=p)
    draw_text(c, caption, x + width / 2, ybase + 18, 24, rgb('#5C5A54'), align='center', mode='top', alpha=p)


def draw_scene_compare(c, t):
    base, maxh = 918, 470
    bar(c, 255, base, 175, maxh * A_FEET / FEET, '#86A9E6', str(A_FEET), '假设全是鸡', t, 0.6)
    bar(c, 645, base, 175, maxh, ORANGE, str(FEET), f'实际 {FEET} 只脚', t, 0.9)
    p = ease_out(clamp((t - 3.2) / 0.5))
    y_a = base - maxh * A_FEET / FEET
    y_f = base - maxh
    c.save()
    c.set_dash([10, 8])
    c.set_line_width(2)
    c.set_source_rgba(*rgb('#C9534B'), 0.55 * p)
    c.move_to(215, y_a)
    c.line_to(905, y_a)
    c.stroke()
    c.move_to(215, y_f)
    c.line_to(905, y_f)
    c.stroke()
    c.restore()
    ax = 540
    c.set_line_width(4)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgba(*rgb(RED), p)
    c.move_to(ax, y_f + 8)
    c.line_to(ax, y_a - 8)
    c.stroke()
    for yy, sgn in ((y_f + 8, 1), (y_a - 8, -1)):
        c.move_to(ax - 8, yy + 10 * sgn)
        c.line_to(ax, yy)
        c.line_to(ax + 8, yy + 10 * sgn)
        c.stroke()
    chip(c, 540, (y_a + y_f) / 2, f'+{DIFF} 只脚', RED, size=28, h=52, alpha=p, scale=0.8 + 0.2 * p)
    a = ease_out(clamp((t - RV['c3_rabbit']) / 0.5))
    if a > 0:
        draw_sprite(c, RABBIT, 820, 358, 86, alpha=a)
        chip(c, 690, 360, '每只多 2 只脚', RED, size=24, h=46, alpha=a, scale=0.8 + 0.2 * a)


def draw_scene_replace(c, t):
    rep_times = {idx: FLIP_START + j * FLIP_INT for j, idx in enumerate(REPLACE_ORDER)}
    draw_grid(c, t, 'mix', rep_times)
    nrep = sum(1 for rt in rep_times.values() if t >= rt)
    rabbits = nrep
    chickens = HEADS - nrep
    feet = A_FEET + 2 * nrep
    last = 0
    if nrep:
        last = FLIP_START + (nrep - 1) * FLIP_INT
    pulse = 1 + 0.18 * math.exp(-max(0, t - last) * 7) if last else 1
    chip(c, 205, 322, f'兔 {rabbits}', ORANGE_DK, size=27, h=50, scale=pulse)
    chip(c, 540, 322, f'鸡 {chickens}', BLUE, size=27, h=50)
    chip(c, 862, 322, f'脚 {feet}', PURPLE_TXT, size=27, h=50, scale=pulse)


def draw_icon_grid(c, kind, n, x0, y0, w, h, t, t_start, gap):
    cols, rows, cw, ch, icon = best_grid(n, w, h, 88)
    for i in range(n):
        cx = x0 + cw * (i % cols + 0.5)
        cy = y0 + ch * (i // cols + 0.5)
        sc, al = pop(t, t_start + i * gap, 0.25)
        draw_sprite(c, CHICK if kind == 'c' else RABBIT, cx, cy, icon, alpha=al, sx=sc, sy=sc)


def draw_scene_verify(c, t):
    stroke_rrect(c, 76, 286, 540, 690, 70, rgba('#FFFFFF'), 28)
    stroke_rrect(c, 90, 300, 512, 662, 58, rgba(ORANGE), 34)
    stroke_rrect(c, 626, 286, 380, 690, 70, rgba('#FFFFFF'), 28)
    stroke_rrect(c, 640, 300, 352, 662, 58, rgba(ORANGE), 34)
    draw_icon_grid(c, 'c', CHICKENS, 112, 330, 468, 610, t, 0.2, 0.03)
    draw_icon_grid(c, 'r', RABBITS, 662, 330, 308, 610, t, 1.2, 0.03)
    a = ease_out(clamp((t - 3.0) / 0.4))
    chip(c, 340, 262, f'鸡 {CHICKENS} 只', BLUE, size=27, h=50, alpha=a)
    chip(c, 812, 262, f'兔 {RABBITS} 只', ORANGE_DK, size=27, h=50, alpha=a)
    a2 = ease_out(clamp((t - 4.0) / 0.4))
    if a2 > 0:
        for cx, cy in ((566, 330), (948, 330)):
            ellipse(c, cx, cy, 26, 26, fill=rgba('#2F8F5B', a2))
            check_icon(c, cx, cy, 15, '#FFFFFF')
    sp = clamp((t - RV['c5_ans']) / 1.2)
    if sp > 0:
        for i, (sx, sy, r) in enumerate([(300, 380, 12), (470, 340, 8), (760, 380, 14),
                                         (900, 460, 9), (200, 900, 10), (980, 880, 12), (540, 980, 8)]):
            star(c, sx, sy, r, '#F6B93B', sp * (0.6 + 0.4 * math.sin(t * 4 + i)))


def draw_scene_challenge(c, t):
    chip(c, 235, 330, f'{CH_HEADS} 个头', BLUE, size=30, h=56)
    chip(c, 830, 330, f'{CH_FEET} 只脚', RED, size=30, h=56)
    reveal = RV['c6_cards']
    if t < reveal:
        qbubble(c, 540, 600, 92)
        for i in range(3):
            a = 0.35 + 0.55 * (0.5 + 0.5 * math.sin(t * 5 - i * 1.2))
            ellipse(c, 500 + i * 40, 800, 9, 9, fill=rgba(PURPLE_TXT, a))
        label = '想一想' if t < RV['c6_mid'] + 0.4 else '算一算'
        draw_text(c, label, 540, 840, 32, rgb(PURPLE_TXT), align='center', mode='top',
                  alpha=0.6 + 0.25 * math.sin(t * 2))
    else:
        p = ease_out(clamp((t - reveal) / 0.5))
        for cx, label, col, kind in ((330, f'兔 {CH_RABBITS} 只', ORANGE_DK, 'r'),
                                     (750, f'鸡 {CH_CHICKENS} 只', BLUE, 'c')):
            fill_rrect(c, cx - 155, 520 + (1 - p) * 30, 310, 230, 30, rgba('#FFFFFF', p))
            stroke_rrect(c, cx - 155, 520 + (1 - p) * 30, 310, 230, 30, rgba(col, p), 6)
            draw_sprite(c, RABBIT if kind == 'r' else CHICK, cx - 70, 635 + (1 - p) * 30, 100, alpha=p)
            draw_text(c, label, cx + 55, 635 + (1 - p) * 30, 36, rgb(col), align='center',
                      mode='middle', alpha=p)
        pa = ease_out(clamp((t - reveal - 0.5) / 0.4))
        if pa > 0:
            ellipse(c, 940, 480, 30, 30, fill=rgba('#2F8F5B', pa))
            check_icon(c, 940, 480, 18, '#FFFFFF')
            for i, (sx, sy, r) in enumerate([(240, 440, 12), (880, 360, 10), (540, 800, 9)]):
                star(c, sx, sy, r, '#F6B93B', pa * (0.6 + 0.4 * math.sin(t * 4 + i)))


# ---------------------------------------------------------------- bottom
def bottom_content(c, idx, t):
    draw_pill_bottom(c, BOT_PILL[idx])
    if idx == 0:
        formula_line(c, [(str(HEADS), INK, True), (' 个头  ·  ', INK), (str(FEET), INK, True), (' 只脚', INK)],
                     1270, size=58, t=t, t0=1.0)
        draw_bubble(c, BUBBLE[0], 1448, alpha=ease_out(clamp((t - 2.2) / 0.4)))
    elif idx == 1:
        formula_line(c, [('假设全是鸡', INK)], 1215, size=50, t=t, t0=RV['c2_l1'])
        formula_line(c, [(f'{HEADS} × 2 = ', INK), (str(A_FEET), INK, True), ('（只脚）', INK)],
                     1310, size=56, t=t, t0=RV['c2_l2'])
        draw_bubble(c, BUBBLE[1], 1448, alpha=ease_out(clamp((t - 1.2) / 0.4)))
    elif idx == 2:
        formula_line(c, [('实际 ', INK), (str(FEET), INK, True), (' 只脚', INK)],
                     1215, size=50, t=t, t0=RV['c3_l1'])
        formula_line(c, [(f'{FEET} − {A_FEET} = ', INK), (str(DIFF), INK, True), ('（只脚）', INK)],
                     1310, size=56, t=t, t0=RV['c3_l2'])
        draw_bubble(c, BUBBLE[2], 1448, alpha=ease_out(clamp((t - 1.4) / 0.4)))
    elif idx == 3:
        formula_line(c, [(f'{DIFF} ÷ 2 = ', INK), (str(RABBITS), INK, True), ('（只兔）', INK)],
                     1220, size=54, t=t, t0=RV['c4_l1'])
        formula_line(c, [(f'{HEADS} − {RABBITS} = ', INK), (str(CHICKENS), INK, True), ('（只鸡）', INK)],
                     1320, size=54, t=t, t0=RV['c4_l2'])
        draw_bubble(c, BUBBLE[3], 1448, alpha=ease_out(clamp((t - 1.0) / 0.4)))
    elif idx == 4:
        formula_line(c, [(f'{CHICKENS} × 2 = {C_FEET}（只脚）', INK)], 1195, size=46, t=t, t0=RV['c5_l1'])
        formula_line(c, [(f'{RABBITS} × 4 = {R_FEET}（只脚）', INK)], 1270, size=46, t=t, t0=RV['c5_l2'])
        formula_line(c, [(f'{C_FEET} + {R_FEET} = ', INK), (str(FEET), INK, True), ('（只脚）', INK)],
                     1345, size=46, t=t, t0=RV['c5_l3'])
        draw_bubble(c, BUBBLE[4], 1440, alpha=ease_out(clamp((t - 1.6) / 0.4)))
    elif idx == 5:
        if t < RV['c6_mid']:
            formula_line(c, [(f'{CH_HEADS} 个头  ·  ', INK), (f'{CH_FEET} 只脚', INK, True)], 1250,
                         size=52, t=t, t0=0.8)
            draw_bubble(c, BUBBLE[5], 1448, alpha=ease_out(clamp((t - 1.0) / 0.4)))
        else:
            formula_line(c, [(f'{CH_HEADS} × 2 = {CH_A}（只脚）', INK)], 1195, size=46, t=t, t0=RV['c6_l1'])
            formula_line(c, [(f'{CH_FEET} − {CH_A} = {CH_DIFF}（只脚）', INK)], 1270, size=46, t=t,
                         t0=RV['c6_l2'])
            formula_line(c, [(f'{CH_DIFF} ÷ 2 = ', INK), (str(CH_RABBITS), INK, True), ('（只兔）', INK)],
                         1345, size=46, t=t, t0=RV['c6_l3'])
            if t < RV['c6_cards']:
                draw_bubble(c, BUBBLE6_MID, 1440, alpha=ease_out(clamp((t - RV['c6_mid']) / 0.4)))
            else:
                draw_bubble(c, BUBBLE6_ANS, 1440, alpha=ease_out(clamp((t - RV['c6_cards']) / 0.4)))


# ---------------------------------------------------------------- frame
def draw_frame(c, idx, t_global, t):
    c.set_source_surface(BG, 0, 0)
    c.paint()
    draw_header(c, idx, t)
    if idx == 0:
        draw_pen(c)
        draw_scene_intro(c, t)
    elif idx == 1:
        draw_pen(c)
        draw_scene_assume(c, t)
    elif idx == 2:
        draw_pen(c)
        draw_scene_compare(c, t)
    elif idx == 3:
        draw_pen(c)
        draw_scene_replace(c, t)
    elif idx == 4:
        draw_scene_verify(c, t)
    else:
        draw_pen(c)
        draw_scene_challenge(c, t)
    bottom_content(c, idx, t)
    draw_progress(c, idx, t)
    draw_badge(c)
    if t < 0.22:
        c.set_source_rgba(1, 1, 1, 0.85 * (1 - t / 0.22))
        c.rectangle(0, 0, W, H)
        c.fill()


# ---------------------------------------------------------------- narration / TTS
def make_narration():
    t = {}
    t['01'] = (f'鸡兔同笼问题。笼子里有鸡也有兔，从上面数，一共有{cn(HEADS)}个头；'
               f'从下面数，一共有{cn(FEET)}只脚。问：鸡和兔各有多少只？')
    t['02'] = (f'我们可以用假设法。先假设笼子里全都是鸡。每只鸡有两只脚，'
               f'{cn(HEADS)}只鸡，就一共有{cn(HEADS)}乘二，等于{cn(A_FEET)}只脚。')
    t['03'] = (f'可是题目说有{cn(FEET)}只脚。{cn(FEET)}减{cn(A_FEET)}，等于{cn(DIFF)}。'
               f'少了{cn(DIFF)}只脚，说明笼子里还有兔子。每只兔子比鸡多两只脚。')
    t['04'] = (f'每把一只鸡换成一只兔子，就会多出两只脚。要把少的{cn(DIFF)}只脚补上，'
               f'需要换{cn(DIFF)}除以二，等于{cn(RABBITS)}只兔子。所以兔子有{cn(RABBITS)}只，'
               f'鸡就是{cn(HEADS)}减{cn(RABBITS)}，等于{cn(CHICKENS)}只。')
    t['05'] = (f'我们来验证一下。{cn(CHICKENS)}只鸡，每只两只脚，一共{cn(C_FEET)}只脚；'
               f'{cn(RABBITS)}只兔子，每只四只脚，一共{cn(R_FEET)}只脚。'
               f'{cn(C_FEET)}加{cn(R_FEET)}，正好是{cn(FEET)}只脚。鸡{cn(CHICKENS)}只，兔{cn(RABBITS)}只。')
    t['06a'] = (f'考考你：如果笼子里有{cn(CH_HEADS)}个头，{cn(CH_FEET)}只脚，'
                f'鸡和兔各有多少只？先想一想。')
    t['06b'] = (f'用同样的方法，{cn(CH_HEADS)}乘二等于{cn(CH_A)}，'
                f'{cn(CH_FEET)}减{cn(CH_A)}等于{cn(CH_DIFF)}，{cn(CH_DIFF)}除以二等于{cn(CH_RABBITS)}。'
                f'所以兔子有{cn(CH_RABBITS)}只，鸡有{cn(CH_CHICKENS)}只。你算对了吗？')
    return t


def ensure_voice(cfg, workdir, force=False):
    voice_dir = os.path.join(workdir, 'voice')
    os.makedirs(voice_dir, exist_ok=True)
    texts = make_narration()
    meta_path = os.path.join(voice_dir, 'meta.json')
    key = hashlib.sha1(json.dumps([texts, cfg['voice']], sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    files = {k: os.path.join(voice_dir, f'{k}.mp3') for k in texts}
    if not force and os.path.exists(meta_path):
        try:
            meta = json.load(open(meta_path, encoding='utf-8'))
        except Exception:
            meta = {}
        if meta.get('key') == key and all(os.path.exists(p) for p in files.values()):
            return texts, files
    for k, text in texts.items():
        out = files[k]
        cmd = [sys.executable, '-m', 'edge_tts', '--voice', cfg['voice']['name'],
               f"--rate={cfg['voice'].get('rate', '+0%')}", '--text', text, '--write-media', out]
        subprocess.run(cmd, check=True)
        print('tts:', k)
    with open(meta_path, 'w', encoding='utf-8') as f:
        json.dump({'key': key, 'voice': cfg['voice']}, f, ensure_ascii=False, indent=2)
    return texts, files


# ---------------------------------------------------------------- timeline
def ffprobe_duration(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                   '-of', 'csv=p=0', path])
    return float(out.strip())


def build_timeline(files):
    v = {k: ffprobe_duration(p) for k, p in files.items()}
    ans_off = 0.8 + v['06a'] + 3.3
    dur = [0.8 + v['01'] + 2.2,
           0.7 + v['02'] + 1.7,
           0.7 + v['03'] + 1.6,
           0.7 + v['04'] + 2.0,
           0.7 + v['05'] + 1.8,
           ans_off + v['06b'] + 1.6]
    starts = [0.0]
    for d in dur[:-1]:
        starts.append(starts[-1] + d)
    global RV
    RV = {
        'c2_l1': 2.0,
        'c2_l2': 0.50 * v['02'],
        'c2_hl': 0.82 * v['02'],
        'c3_l1': 0.9,
        'c3_l2': 0.26 * v['03'],
        'c3_hl': 0.40 * v['03'],
        'c3_rabbit': 0.72 * v['03'],
        'c4_l1': 0.45 * v['04'],
        'c4_hl': 0.58 * v['04'],
        'c4_l2': 0.76 * v['04'],
        'c4_hl2': 0.90 * v['04'],
        'c5_l1': 0.14 * v['05'],
        'c5_l2': 0.40 * v['05'],
        'c5_l3': 0.66 * v['05'],
        'c5_ans': 0.87 * v['05'],
        'c6_mid': ans_off,
        'c6_l1': ans_off + 0.12 * v['06b'],
        'c6_l2': ans_off + 0.30 * v['06b'],
        'c6_l3': ans_off + 0.45 * v['06b'],
        'c6_cards': ans_off + 0.55 * v['06b'],
    }
    return dur, starts, v, ans_off


# ---------------------------------------------------------------- audio
def read_wav(path):
    with wave.open(path, 'rb') as w:
        n = w.getnframes()
        ch = w.getnchannels()
        sr = w.getframerate()
        data = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
        if ch == 2:
            data = data.reshape(-1, 2).mean(axis=1)
        return data, sr


def build_audio(files, dur, starts, v, ans_off, total, workdir):
    SR = 48000
    n = int((total + 1.0) * SR)
    mix = np.zeros(n, np.float32)

    def place(path, at, gain=1.0):
        wav = path.replace('.mp3', '.48k.wav')
        if not os.path.exists(wav):
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', path, '-ar', str(SR), '-ac', '1', wav], check=True)
        data, sr = read_wav(wav)
        idx = int(at * SR)
        m = min(len(data), n - idx)
        if m > 0:
            mix[idx:idx + m] += data[:m] * gain

    place(files['01'], starts[0] + 0.8)
    place(files['02'], starts[1] + 0.7)
    place(files['03'], starts[2] + 0.7)
    place(files['04'], starts[3] + 0.7)
    place(files['05'], starts[4] + 0.7)
    place(files['06a'], starts[5] + 0.8)
    place(files['06b'], starts[5] + ans_off)
    assets = bgm.ensure_assets(workdir, int(total) + 10)
    bg, sr = read_wav(assets['bgm'])
    m = min(len(bg), n)
    mix[:m] += bg[:m] * 0.13
    pop, _ = read_wav(assets['pop'])
    ding, _ = read_wav(assets['ding'])

    def sfx(data, at, gain):
        idx = int(at * SR)
        m = min(len(data), n - idx)
        if m > 0:
            mix[idx:idx + m] += data[:m] * gain

    for i in range(min(10, HEADS)):
        sfx(pop, starts[1] + 0.25 + i * 0.035, 0.07)
    for j in range(min(RABBITS, 24)):
        sfx(pop, starts[3] + FLIP_START + j * FLIP_INT, 0.10)
    last_flip = FLIP_START + max(0, RABBITS - 1) * FLIP_INT
    for at in (starts[3] + last_flip + 0.4, starts[4] + RV['c5_ans'] + 0.2,
               starts[5] + RV['c6_cards'] + 0.2):
        sfx(ding, at, 0.16)
    peak = np.max(np.abs(mix)) + 1e-9
    mix = mix / peak * 0.92
    mix = np.tanh(mix * 1.15) * 0.95
    st = np.zeros((n, 2), np.float32)
    st[:, 0] = mix
    st[:, 1] = mix
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    out = os.path.join(workdir, 'mix.wav')
    with wave.open(out, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return out


# ---------------------------------------------------------------- render
def chapter_at(tg, starts):
    idx = 0
    for j, st in enumerate(starts):
        if tg >= st:
            idx = j
    return idx


def render_stills(dur, starts, outdir):
    os.makedirs(outdir, exist_ok=True)
    total = sum(dur)
    times = [4, 12, starts[1] + 8, starts[2] + 8, starts[3] + 10,
             starts[4] + 9, starts[5] + 6, min(total - 2, starts[5] + 22)]
    for i, tg in enumerate(times):
        idx = chapter_at(tg, starts)
        t = tg - starts[idx]
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        c = cairo.Context(surf)
        draw_frame(c, idx, tg, t)
        surf.write_to_png(os.path.join(outdir, f'still_{i:02d}_{tg:.0f}s.png'))
        print('still', i, 'chapter', idx + 1, 't', round(t, 1))


def render_video(dur, starts, audio_path, outdir, name):
    os.makedirs(outdir, exist_ok=True)
    total = sum(dur)
    nframes = int(total * FPS)
    out = os.path.join(outdir, name)
    cmd = ['ffmpeg', '-y', '-v', 'error',
           '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', audio_path,
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    c = cairo.Context(surf)
    for f in range(nframes):
        tg = f / FPS
        idx = chapter_at(tg, starts)
        draw_frame(c, idx, tg, tg - starts[idx])
        surf.flush()
        p.stdin.write(surf.get_data())
        if f % 240 == 0:
            print(f'frame {f}/{nframes} ({f / nframes * 100:.1f}%)', flush=True)
    p.stdin.close()
    p.wait()
    print('video done:', out)
    return out


def load_config(path):
    with open(path, encoding='utf-8') as f:
        cfg = json.load(f)
    return cfg


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--config', default=os.path.join(ROOT, 'config.example.json'))
    ap.add_argument('--workdir', default=os.path.join(ROOT, 'work'))
    ap.add_argument('--outdir', default=os.path.join(ROOT, 'out'))
    ap.add_argument('--stills', action='store_true')
    ap.add_argument('--revoice', action='store_true')
    args = ap.parse_args()
    cfg = load_config(args.config)
    init_content(cfg)
    os.makedirs(args.workdir, exist_ok=True)
    texts, files = ensure_voice(cfg, args.workdir, force=args.revoice)
    with open(os.path.join(args.workdir, 'narration.txt'), 'w', encoding='utf-8') as f:
        for k in ['01', '02', '03', '04', '05', '06a', '06b']:
            f.write(f'[{k}]\n{texts[k]}\n\n')
    dur, starts, v, ans_off = build_timeline(files)
    total = sum(dur)
    print('durations', [round(d, 2) for d in dur], 'total', round(total, 2))
    if args.stills:
        render_stills(dur, starts, os.path.join(args.workdir, 'stills'))
        return
    audio = build_audio(files, dur, starts, v, ans_off, total, args.workdir)
    render_video(dur, starts, audio, args.outdir, cfg.get('output', 'output.mp4'))


if __name__ == '__main__':
    main()
