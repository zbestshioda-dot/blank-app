"""🏚️ Synthesise the haunted house loop (public/assets/music/haunt.mp3): wind, a low drone, a slightly out-of-tune ranat
(Thai xylophone) playing sparse phrases, and one far temple gong. Seeded, so the same file comes out every time.

    python3 tools/make_haunt_music.py      (needs numpy, scipy, ffmpeg)

The loop is seamless: everything that rings past the end is folded back onto the start, and the wind is cross-faded.
"""
import os, subprocess, tempfile
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR, LEN, TAIL = 44100, 96.0, 6.0
N, T = int(SR * LEN), int(SR * TAIL)
rng = np.random.default_rng(99)
t = np.arange(N + T) / SR
out = np.zeros(N + T)

def band(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)

# 🌬️ wind: three noise bands that swell and fade on slow cycles that fit the loop exactly
wind = np.zeros(N + T)
for lo, hi, per, ph, v in [(180, 420, LEN / 3, 0, .5), (420, 900, LEN / 4, 1.7, .32), (900, 1800, LEN / 6, 3.1, .14)]:
    lfo = .35 + .65 * (.5 + .5 * np.sin(2 * np.pi * t / per + ph)) ** 2
    wind += band(rng.standard_normal(N + T), lo, hi) * lfo * v
gust = (.5 + .5 * np.sin(2 * np.pi * t / (LEN / 2) + .4)) ** 3                     # two long gusts per loop
wind += band(rng.standard_normal(N + T), 300, 1200) * gust * .35
out += wind / np.abs(wind).max() * .45

# 🎚️ drone: two low tones a hair apart (slow beating) and a fifth above, very quiet
for f, v in [(55, .06), (55.25, .05), (82.6, .025)]: out += np.sin(2 * np.pi * f * t) * v * (.7 + .3 * np.sin(2 * np.pi * t / LEN * 2))

# 🎶 ranat: Thai 7-step scale (equal sevenths), a wooden bar = a few fast-dying partials + a mallet click; every note a bit off pitch
STEP = 2 ** (1 / 7)
def bar(f, at, v=1.0):
    n = int(SR * 2.2); tt = np.arange(n) / SR
    f *= 2 ** (rng.uniform(-38, 38) / 1200)                                          # out of tune
    bend = 1 - .012 * (1 - np.exp(-tt * 3))                                         # sags a little as it rings
    s = sum(a * np.sin(2 * np.pi * f * r * np.cumsum(bend) / SR) * np.exp(-tt * d) for r, a, d in [(1, 1, 4.5), (2.92, .35, 11), (5.4, .12, 22)])
    s += band(rng.standard_normal(n), 2000, 6000) * np.exp(-tt * 120) * .25         # the mallet
    i = int(at * SR); m = min(n, N + T - i)
    if m > 0: out[i:i + m] += s[:m] * v * .16
base = 523.25 / STEP ** 2
scale = [base * STEP ** k for k in range(-3, 11)]
at = 3.0
while at < LEN - 4:
    k = rng.integers(3, 10); n = rng.integers(4, 9); gap = rng.choice([.18, .24, .36])
    for j in range(n):
        k = int(np.clip(k + rng.choice([-2, -1, -1, 1, 1, 2]), 0, len(scale) - 1))
        if rng.random() < .25:                                                       # a quick ranat roll on one note
            for r in range(4): bar(scale[k], at + r * .07, .5)
        else: bar(scale[k], at, .9)
        if rng.random() < .3: bar(scale[k] * 2, at + .01, .35)                       # octave doubling
        at += gap * rng.uniform(.8, 1.3)
    at += rng.uniform(6, 11)                                                         # long, uneasy silences
# 🔔 one far temple gong
gt = np.arange(int(SR * 9)) / SR
gong = sum(a * np.sin(2 * np.pi * 98 * r * gt) * np.exp(-gt * d) for r, a, d in [(1, 1, .5), (2.43, .5, .8), (3.9, .3, 1.3), (5.35, .15, 2)])
i = int(SR * 47); out[i:i + gong.size] += gong[:N + T - i] * .12

# 🏛️ room: a long dark reverb (decaying filtered noise) on everything but the wind
ir = band(rng.standard_normal(int(SR * 3)), 150, 3500) * np.exp(-np.arange(int(SR * 3)) / SR * 2.2)
dry = out - wind / np.abs(wind).max() * .45
out += signal.fftconvolve(dry, ir)[:N + T] * .06

# fold the tail onto the start (seamless loop): ringing notes/reverb are added back at the top, the wind is cross-faded
w0 = wind / np.abs(wind).max() * .45; rest = out - w0
fade = np.linspace(0, 1, T)
loop = rest[:N] + w0[:N]; loop[:T] += rest[N:N + T] + (w0[N:N + T] - w0[:T]) * (1 - fade)
loop = signal.sosfilt(signal.butter(1, 40, 'highpass', fs=SR, output='sos'), loop)
loop = np.tanh(loop / np.abs(loop).max() * 2.2) * .85   # soft limiter: louder overall, peaks rounded off

dst = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'music', 'haunt.mp3')
with tempfile.TemporaryDirectory() as d:
    wav = os.path.join(d, 'h.wav'); wavfile.write(wav, SR, (loop * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '64k', dst], check=True)
print('wrote', dst, os.path.getsize(dst), 'bytes')
