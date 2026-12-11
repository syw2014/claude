#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""BGM / SFX 生成器（无需外部素材）。

用法：
    python3 bgm.py --outdir work --duration 240
生成 bgm.wav（柔和钢琴/马林巴风格循环）、pop.wav（图标弹出）、ding.wav（答案提示）。
"""
import argparse
import os
import wave

import numpy as np

SR = 48000


def note(freq, dur, sr=SR, vol=0.2, decay=4.0, attack=0.01):
    n = int(dur * sr)
    t = np.arange(n) / sr
    env = np.minimum(t / attack, 1.0) * np.exp(-t * decay)
    wave_ = (np.sin(2 * np.pi * freq * t)
             + 0.5 * np.sin(2 * np.pi * freq * 2 * t)
             + 0.22 * np.sin(2 * np.pi * freq * 3 * t))
    return (wave_ * env * vol).astype(np.float32)


def make_bgm(total, sr=SR):
    bpm = 96
    beat = 60 / bpm
    chord_dur = beat * 4
    chords = [(261.63, 329.63, 392.00),
              (196.00, 246.94, 293.66),
              (220.00, 261.63, 329.63),
              (174.61, 220.00, 261.63)]
    bars = 4
    loop_len = chord_dur * bars
    n_loop = int(loop_len * sr)
    loop = np.zeros(n_loop, np.float32)
    for ci, (c1, c2, c3) in enumerate(chords):
        start = ci * chord_dur
        idx = int(start * sr)
        end = min(n_loop, int((start + chord_dur) * sr))
        tt = np.arange(end - idx) / sr
        env = np.minimum(tt / 0.8, 1.0) * np.minimum((chord_dur - tt) / 0.8, 1.0)
        pad = (np.sin(2 * np.pi * c1 * tt)
               + np.sin(2 * np.pi * c2 * tt)
               + np.sin(2 * np.pi * c3 * tt)) * 0.035 * env
        loop[idx:end] += pad
        bass = note(c1 / 2, chord_dur * 0.95, vol=0.10, decay=1.2)
        seg2 = np.zeros(n_loop, np.float32)
        m = min(len(bass), n_loop - idx)
        seg2[idx:idx + m] = bass[:m]
        loop += seg2
        arp = [c1 * 2, c2 * 2, c3 * 2, c2 * 2, c1 * 2, c3 * 2, c2 * 2, c3 * 2]
        step = beat / 2
        for k, f in enumerate(arp):
            st = int((start + k * step) * sr)
            if st >= n_loop:
                break
            p = note(f, step * 1.7, vol=0.055, decay=5.5, attack=0.004)
            m = min(len(p), n_loop - st)
            loop[st:st + m] += p[:m]
    rng = np.random.default_rng(7)
    for k in range(int(loop_len / beat)):
        st = int((k * beat + beat / 2) * sr)
        ln = int(0.05 * sr)
        m = min(ln, n_loop - st)
        if m <= 0:
            continue
        noise = rng.standard_normal(m).astype(np.float32)
        env = np.exp(-np.arange(m) / sr * 60) * 0.012
        loop[st:st + m] += noise * env
    reps = int(np.ceil((total + 2) / loop_len))
    full = np.tile(loop, reps)[:int((total + 1) * sr)]
    fin = int(1.2 * sr)
    fout = int(3.0 * sr)
    full[:fin] *= np.linspace(0, 1, fin)
    full[-fout:] *= np.linspace(1, 0, fout)
    return np.tanh(full * 1.1) * 0.85


def make_pop():
    n = int(SR * 0.12)
    t = np.arange(n) / SR
    f = 700 + 900 * (t / 0.12)
    env = np.exp(-t * 35) * np.minimum(t / 0.004, 1)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env * 0.5).astype(np.float32)


def make_ding():
    n = int(SR * 1.1)
    t = np.arange(n) / SR
    env = np.exp(-t * 5)
    w = (np.sin(2 * np.pi * 880 * t)
         + 0.8 * np.sin(2 * np.pi * 1318.5 * t)
         + 0.3 * np.sin(2 * np.pi * 1760 * t)) * env * 0.22
    return w.astype(np.float32)


def write_wav(path, x, sr=SR):
    x = np.clip(x, -1, 1)
    stereo = np.zeros((len(x), 2), np.float32)
    stereo[:, 0] = x
    stereo[:, 1] = x
    pcm = (stereo * 32767).astype(np.int16)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def ensure_assets(outdir, duration=240):
    os.makedirs(outdir, exist_ok=True)
    paths = {
        'bgm': os.path.join(outdir, 'bgm.wav'),
        'pop': os.path.join(outdir, 'pop.wav'),
        'ding': os.path.join(outdir, 'ding.wav'),
    }
    if not os.path.exists(paths['bgm']):
        write_wav(paths['bgm'], make_bgm(duration))
    if not os.path.exists(paths['pop']):
        write_wav(paths['pop'], make_pop())
    if not os.path.exists(paths['ding']):
        write_wav(paths['ding'], make_ding())
    return paths


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--outdir', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work'))
    ap.add_argument('--duration', type=float, default=240)
    args = ap.parse_args()
    p = ensure_assets(args.outdir, args.duration)
    print('audio assets:', p)
