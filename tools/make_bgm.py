#!/usr/bin/env python3
"""BGM を合成して audio/*.mp3 を作る (オリジナル曲。外部の音源は使わない)

  campagne  … 田園・平坦ステージ: ミュゼット風のワルツ (アコーディオン)
  montagne  … 山岳ステージ: ホルンと弦楽器の雄大な曲
  chrono    … タイムトライアル: 刻むリズムの曲

使い方: python3 tools/make_bgm.py   (numpy と ffmpeg が必要)
ループの継ぎ目が切れないよう、残響は曲の頭に回り込ませている (循環たたみこみ)。
"""
import json, os, subprocess, wave
import numpy as np

SR = 32000
OUT = os.path.join(os.path.dirname(__file__), '..', 'audio')
rng = np.random.default_rng(7)

NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}


def hz(n):
    """'A4' → 440"""
    name, octv = n[:-1], int(n[-1])
    m = NOTE[name] + (octv + 1) * 12
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a, r, sus=1.0, decay=None):
    e = np.ones(n) * sus
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na: e[:na] = np.linspace(0, 1, na) * (1 if decay is None else 1)
    if decay is not None:
        t = np.arange(n) / SR
        e = np.minimum(e, np.exp(-t / decay) * (1 - sus) + sus) if sus < 1 else e * np.exp(-t / decay)
        if na: e[:na] *= np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def additive(f, dur, harm, vib=0.0, vibf=5.5, detune=0.0, phase=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    fm = f * (1 + detune) * (1 + vib * np.sin(2 * np.pi * vibf * t) * np.clip(t / 0.4, 0, 1))
    ph = 2 * np.pi * np.cumsum(fm) / SR
    out = np.zeros(n)
    for k, a in enumerate(harm, 1):
        if f * k > SR / 2.2: break
        out += a * np.sin(k * ph + (phase[k] if phase is not None else 0))
    return out


# ---- 楽器 ----
def accordion(f, dur, vol=1.0):
    harm = [1, 0.7, 0.55, 0.42, 0.33, 0.25, 0.2, 0.15, 0.12, 0.09, 0.07, 0.05]
    # ミュゼットの調律: 3 枚のリードを少しずらして「ゆらぎ」を出す
    s = additive(f, dur, harm) + 0.8 * additive(f, dur, harm, detune=0.0045) + 0.7 * additive(f, dur, harm, detune=-0.0038)
    return vol * 0.25 * s * env(len(s), 0.025, 0.07, sus=0.9)


def acc_bass(f, dur, vol=1.0):
    s = additive(f, dur, [1, 0.6, 0.35, 0.2, 0.12, 0.08])
    return vol * 0.5 * s * env(len(s), 0.01, 0.05, sus=0.25, decay=0.18)


def acc_chord(fs, dur, vol=1.0):
    out = sum(additive(f, dur, [1, 0.5, 0.3, 0.2, 0.1]) + 0.7 * additive(f, dur, [1, 0.5, 0.3], detune=0.004) for f in fs)
    return vol * 0.16 * out * env(int(dur * SR), 0.01, 0.04, sus=0.35, decay=0.12)


def horn(f, dur, vol=1.0):
    harm = [1, 0.55, 0.3, 0.18, 0.1, 0.06, 0.03]
    s = additive(f, dur, harm, vib=0.004, vibf=5.0)
    e = env(len(s), 0.12, 0.25, sus=1.0)
    return vol * 0.35 * s * e


def strings(f, dur, vol=1.0, att=0.35):
    harm = [1 / k for k in range(1, 14)]
    s = sum(additive(f, dur, harm, detune=d, vib=0.003, vibf=4.8 + d * 300) for d in (-0.003, 0.0, 0.0035))
    return vol * 0.09 * s * env(len(s), att, 0.4)


def pluck(f, dur, vol=1.0):
    s = additive(f, dur, [1, 0.5, 0.33, 0.25, 0.15, 0.1])
    return vol * 0.3 * s * env(len(s), 0.003, 0.05, sus=0.0, decay=0.35)


def glock(f, dur, vol=1.0):
    s = additive(f, dur, [1, 0, 0, 0.3, 0, 0, 0.1])
    return vol * 0.18 * s * env(len(s), 0.002, 0.1, sus=0.0, decay=0.5)


def timpani(f, dur, vol=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.15 * np.exp(-t / 0.05))) / SR) + 0.3 * rng.standard_normal(n) * np.exp(-t / 0.02)
    return vol * 0.6 * s * np.exp(-t / 0.6)


def kick(dur=0.3, vol=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    return vol * 0.9 * np.sin(2 * np.pi * np.cumsum(50 + 90 * np.exp(-t / 0.04)) / SR) * np.exp(-t / 0.15)


def snare(dur=0.25, vol=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n); nz = nz - np.concatenate([[0], nz[:-1]]) * 0.6
    return vol * (0.35 * nz * np.exp(-t / 0.07) + 0.3 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.06))


def hat(dur=0.08, vol=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n); nz = nz - np.concatenate([[0], nz[:-1]])
    return vol * 0.12 * nz * np.exp(-t / 0.02)


def synth_bass(f, dur, vol=1.0):
    s = additive(f, dur, [1 / k for k in range(1, 9)])
    return vol * 0.4 * s * env(len(s), 0.005, 0.03, sus=0.6, decay=0.2)


class Track:
    def __init__(self, seconds):
        self.n = int(round(seconds * SR))
        self.buf = np.zeros(self.n)

    def put(self, t, sig):
        i = int(round(t * SR)) % self.n
        L = len(sig)
        end = i + L
        if end <= self.n:
            self.buf[i:end] += sig
        else:  # ループの頭に回り込ませる
            k = self.n - i
            self.buf[i:] += sig[:k]
            rest = sig[k:]
            self.buf[:len(rest)] += rest[: self.n]

    def reverb(self, sec=2.2, wet=0.25):
        n = int(sec * SR); t = np.arange(n) / SR
        ir = rng.standard_normal(n) * np.exp(-t / (sec / 5))
        ir = np.convolve(ir, np.ones(6) / 6, 'same')  # 少し高音を落とす
        ir /= np.sqrt((ir ** 2).sum())
        pad = np.zeros(self.n); pad[: min(n, self.n)] = ir[: self.n]
        wetsig = np.real(np.fft.ifft(np.fft.fft(self.buf) * np.fft.fft(pad)))  # 循環たたみこみ = 継ぎ目なし
        self.buf = self.buf * (1 - wet * 0.5) + wetsig * wet

    def master(self):
        b = self.buf - self.buf.mean()
        b = np.tanh(b / (np.abs(b).max() + 1e-9) * 1.2) / np.tanh(1.2)
        return b * 0.89


def chord_notes(name, octave=4):
    """'G' 'D7' 'Em' 'Am' 'Bb' 'Gm' 'Csus' → 周波数のリスト"""
    root = name[0] + (name[1] if len(name) > 1 and name[1] in '#b' else '')
    rest = name[len(root):]
    r = NOTE[root]
    iv = [0, 4, 7]
    if rest.startswith('m') and not rest.startswith('maj'): iv = [0, 3, 7]
    if rest.endswith('7'): iv = iv + [10]
    if rest == 'sus': iv = [0, 5, 7]
    base = 440.0 * 2 ** ((r + (octave + 1) * 12 - 69) / 12)
    return [base * 2 ** (i / 12) for i in iv], base


def melody(track, start, beat, notes, inst, vol=1.0, octave_shift=0, gap=0.92):
    t = start
    for n, d in notes:
        if n != 'r':
            f = hz(n) * 2 ** octave_shift
            track.put(t, inst(f, d * beat * gap + 0.05, vol))
        t += d * beat
    return t


# ---------------- 田園のワルツ (ト長調・3拍子) ----------------
def campagne():
    bpm = 162; beat = 60 / bpm; bar = 3 * beat
    chordsA = ['G', 'G', 'D7', 'D7', 'D7', 'D7', 'G', 'G', 'G', 'G7', 'C', 'C', 'G', 'D7', 'G', 'G']
    chordsB = ['Em', 'Em', 'Am', 'Am', 'D7', 'D7', 'G', 'G', 'C', 'C', 'G', 'Em', 'Am', 'D7', 'D7', 'G']
    A = [('D5', 1), ('G5', 1), ('B5', 1), ('A5', 2), ('G5', 1), ('F#5', 1), ('A5', 1), ('C6', 1), ('B5', 2), ('A5', 1),
         ('C6', 1), ('B5', 1), ('A5', 1), ('G5', 1), ('F#5', 1), ('E5', 1), ('D5', 1), ('F#5', 1), ('A5', 1), ('G5', 3),
         ('D5', 1), ('G5', 1), ('B5', 1), ('D6', 2), ('B5', 1), ('C6', 1), ('B5', 1), ('A5', 1), ('E6', 2), ('C6', 1),
         ('B5', 1), ('A5', 1), ('G5', 1), ('A5', 0.5), ('B5', 0.5), ('A5', 1), ('F#5', 1), ('G5', 1), ('B5', 1), ('A5', 1), ('G5', 3)]
    B = [('B4', 1), ('E5', 1), ('G5', 1), ('B5', 2), ('A5', 1), ('A5', 1), ('C6', 1), ('E6', 1), ('E6', 2), ('D6', 1),
         ('D6', 1), ('C6', 1), ('A5', 1), ('F#5', 2), ('A5', 1), ('G5', 1), ('B5', 1), ('D6', 1), ('G6', 2), ('D6', 1),
         ('E6', 1), ('D6', 1), ('C6', 1), ('E5', 2), ('G5', 1), ('D6', 1), ('B5', 1), ('G5', 1), ('B5', 2), ('E5', 1),
         ('C6', 1), ('A5', 1), ('E5', 1), ('F#5', 1), ('A5', 1), ('D6', 1), ('C6', 1), ('B5', 1), ('A5', 1), ('G5', 3)]
    form = [('A', chordsA, A, 0), ('B', chordsB, B, 0), ('A', chordsA, A, 1)]
    total = sum(len(c) for _, c, _, _ in form) * bar
    tr = Track(total)
    t0 = 0
    for name, chords, mel, var in form:
        # 伴奏: 1拍目にベース、2・3拍目に和音 (ブン・チャッ・チャッ)
        for i, ch in enumerate(chords):
            fs, base = chord_notes(ch, 3)
            bass = base / 2 if i % 2 == 0 else base / 2 * 2 ** (7 / 12) / (2 if ch[0] in 'ABC' else 1)
            tb = t0 + i * bar
            tr.put(tb, acc_bass(bass, beat * 0.95, 1.0))
            tr.put(tb + beat, acc_chord(fs, beat * 0.6, 0.8))
            tr.put(tb + 2 * beat, acc_chord(fs, beat * 0.6, 0.7))
            if var and i % 4 == 3: tr.put(tb + 2 * beat, glock(hz('D6') if ch[0] in 'GDB' else hz('C6'), 0.8, 0.6))
        melody(tr, t0, beat, mel, accordion, 1.0)
        if var:  # くり返しは 3 度下でハモる
            melody(tr, t0, beat, [(n if n == 'r' else n, d) for n, d in mel], lambda f, d, v: accordion(f * 2 ** (-4 / 12), d, v * 0.45), 1.0)
        t0 += len(chords) * bar
    tr.reverb(1.6, 0.22)
    return tr.master(), total


# ---------------- 山岳 (ニ短調・雄大に) ----------------
def montagne():
    bpm = 78; beat = 60 / bpm; bar = 4 * beat
    chords = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'F', 'C', 'Bb', 'F', 'C', 'Dm',
              'Gm', 'C', 'F', 'A', 'Dm', 'Bb', 'F', 'C']
    total = len(chords) * bar
    tr = Track(total)
    for i, ch in enumerate(chords):
        fs, base = chord_notes(ch, 3)
        tb = i * bar
        for f in fs[:3]: tr.put(tb, strings(f, bar + 0.3, 0.9 if i < 16 else 1.2))
        tr.put(tb, strings(base / 2, bar + 0.3, 1.2))
        # ハープのアルペジオ (8分)
        arp = [fs[0] * 2, fs[1] * 2, fs[2] * 2, fs[0] * 4, fs[2] * 2, fs[1] * 2, fs[0] * 2, fs[2]]
        for k, f in enumerate(arp):
            tr.put(tb + k * beat / 2, pluck(f, 1.2, 0.55 if i >= 4 else 0.8))
        # ティンパニ
        if i % 4 == 0 or i >= 20: tr.put(tb, timpani(base / 2 if base > 100 else base, 2.0, 0.8))
        if i == 19:
            for k in range(8): tr.put(tb + 2 * beat + k * beat / 4, timpani(hz('A2'), 0.5, 0.25 + k * 0.06))
    mel = [('A4', 2), ('D5', 1), ('E5', 1), ('F5', 3), ('D5', 1), ('C5', 2), ('F5', 1), ('G5', 1), ('E5', 4),
           ('A4', 2), ('D5', 1), ('E5', 1), ('F5', 2), ('G5', 1), ('A5', 1), ('Bb5', 2), ('A5', 1), ('G5', 1), ('A5', 4)]
    melody(tr, 4 * bar, beat, mel, horn, 1.0, octave_shift=-1, gap=0.98)
    mid = [('D5', 2), ('F5', 2), ('C5', 2), ('A4', 2), ('G4', 2), ('C5', 1), ('E5', 1), ('D5', 4)]
    melody(tr, 12 * bar, beat, mid, lambda f, d, v: strings(f, d, v * 2.2, 0.15), 1.0, gap=1.0)
    rise = [('G5', 2), ('Bb5', 2), ('C6', 2), ('E5', 2), ('F5', 2), ('A5', 2), ('A5', 2), ('C#6', 2)]
    melody(tr, 16 * bar, beat, rise, lambda f, d, v: strings(f, d, v * 2.2, 0.15), 1.0, gap=1.0)
    melody(tr, 16 * bar, beat, rise, horn, 0.7, octave_shift=-1, gap=0.98)
    top = [('D6', 2), ('A5', 1), ('F5', 1), ('Bb5', 3), ('D6', 1), ('C6', 2), ('A5', 1), ('F5', 1), ('G5', 2), ('E5', 2)]
    melody(tr, 20 * bar, beat, top, lambda f, d, v: strings(f, d, v * 2.4, 0.12), 1.0, gap=1.0)
    melody(tr, 20 * bar, beat, top, horn, 1.0, octave_shift=-1, gap=0.98)
    tr.reverb(2.8, 0.32)
    return tr.master(), total


# ---------------- タイムトライアル (イ短調・刻む) ----------------
def chrono():
    bpm = 132; beat = 60 / bpm; bar = 4 * beat
    chords = ['Am', 'Am', 'F', 'F', 'C', 'C', 'G', 'G'] * 2 + ['Dm', 'Dm', 'Am', 'Am', 'F', 'G', 'Am', 'Am'] * 2
    total = len(chords) * bar
    tr = Track(total)
    for i, ch in enumerate(chords):
        fs, base = chord_notes(ch, 3)
        tb = i * bar
        for k in range(4):
            tr.put(tb + k * beat, kick(0.3, 0.9))
            if k % 2: tr.put(tb + k * beat, snare(0.25, 0.7 if i >= 4 else 0.0))
        for k in range(8): tr.put(tb + k * beat / 2, hat(0.06, 0.8 if k % 2 else 0.5))
        for k in range(8): tr.put(tb + k * beat / 2, synth_bass(base / 2 * (2 if k % 4 == 3 else 1), beat / 2 * 0.9, 0.9))
        # 弦の 16 分の刻み
        for k in range(16):
            f = fs[[0, 1, 2, 1][k % 4]] * 2
            tr.put(tb + k * beat / 4, strings(f, beat / 4 * 0.8, 0.9, 0.01))
        if i % 8 == 7: tr.put(tb + 3.5 * beat, snare(0.2, 0.5))
    lead = [('E5', 1.5), ('A5', 0.5), ('A5', 1), ('C6', 1), ('B5', 2), ('G5', 2), ('A5', 1.5), ('E5', 0.5), ('F5', 2), ('r', 2), ('C6', 1.5), ('B5', 0.5), ('A5', 1), ('G5', 1), ('E5', 4)]
    for st in (8, 24):
        melody(tr, st * bar, beat, lead + [('r', 10)], horn, 0.9, octave_shift=-1, gap=0.9)  # 8 小節
    tr.reverb(1.2, 0.15)
    return tr.master(), total


def write(name, data, total):
    os.makedirs(OUT, exist_ok=True)
    wav = os.path.join(OUT, name + '.wav')
    pcm = (np.clip(data, -1, 1) * 32767).astype('<i2')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    mp3 = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '96k', mp3], check=True)
    os.remove(wav)
    return {'file': f'audio/{name}.mp3', 'loop': round(total, 4)}


if __name__ == '__main__':
    meta = {}
    for name, fn in [('campagne', campagne), ('montagne', montagne), ('chrono', chrono)]:
        data, total = fn()
        meta[name] = write(name, data, total)
        print(name, f'{total:.1f}s')
    with open(os.path.join(OUT, 'bgm.json'), 'w') as f:
        json.dump(meta, f, indent=1)
