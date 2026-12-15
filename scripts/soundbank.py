"""Regenerate the original effects bank with NumPy, SciPy and FFmpeg.
The game ships with the output so the browser needs no build or network access.
"""
import base64
import json
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal

SR = 44100
rng = np.random.default_rng(74443)
tau = np.pi * 2
bank = {}
parts = []


def time(seconds):
    return np.arange(round(seconds * SR)) / SR


def env(t, fall, rise=.001):
    x = np.maximum(0, t)
    return (1 - np.exp(-x / rise)) * np.exp(-x / fall)


def noise(t, low, high, order=2):
    filt = signal.butter(order, (low, high), btype='bandpass', fs=SR, output='sos')
    x = signal.sosfilt(filt, rng.standard_normal(len(t)))
    return x / max(.0001, x.std())


def chirp(t, start, end, rate):
    return np.sin(tau * (end * t + (start - end) * rate * (1 - np.exp(-t / rate))))


def add(x, delay, y):
    i = round(delay * SR)
    if i < len(x):
        x[i:i+len(y)] += y[:len(x)-i]


def space(x, decay, level):
    # Correlated center, independent early reflections and diffuse stereo tails.
    t = time(decay)
    channels = []
    for side in (-1, 1):
        ir = noise(t, 120, 4700) * env(t-.017, decay*.19, .013)
        ir /= np.linalg.norm(ir)
        for dt, a in [(0.027,.26),(.052,-.39),(.088,.37),(.161,.31)]:
            if dt < decay:
                ir[int((dt+rng.uniform(-.002,.002)*side) * SR)] += a
        channels.append(x + level * signal.fftconvolve(x, ir)[:len(x)])
    return np.array(channels).T


def store(name, x, peak=.86, decay=.43, wet=.2, loop=False, warm=False):
    x = signal.sosfilt(signal.butter(2, 31, btype='highpass', fs=SR, output='sos'), x)
    if not loop:
        x = space(x, decay, wet)
        n = min(len(x)//3, SR//9)
        x[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    else:
        n = SR // 4
        fade = np.linspace(0,1,n)
        x[n:2*n] = fade * x[n:2*n] + (1-fade) * x[-n:]
        x = np.column_stack((x[n:-n], x[n:-n]))
    if warm:
        x = np.tanh(x / max(.0001, np.percentile(np.abs(x), 99.97)))
        x = signal.sosfilt(signal.butter(4, 3600, fs=SR, output='sos'), x, axis=0)
        x *= peak / max(.0001, np.max(np.abs(x)))
    else:
        x *= 1.65 / max(.0001, np.percentile(np.abs(x), 99.94))
        x = peak * np.tanh(x) / 1.05
    # Guards prevent transients from crossing cue boundaries after MP3 encoding.
    parts.append(np.zeros((int(.09 * SR), 2)))
    bank[name] = [round(sum(map(len, parts))/SR,6), round(len(x)/SR,6)]
    parts.append(x)


def impact(name, weight, duration, rumble, peak):
    """Layer an air transient, a short low-mid hit and a receding stereo roll."""
    t = time(duration)
    # A single broad pulse with a softer negative lobe. Keep definition on
    # small speakers without using the old pitched metallic splinters.
    q = (t-.0045)/(.00215*weight**.38)
    x = 1.65*(1-q*q)*np.exp(-.5*q*q)
    x += .74*noise(t, 175, 1180, 3)*env(t, .048*weight, .0009)
    x += .26*noise(t, 850, 3350, 3)*env(t, .018, .00055)
    x += .82*noise(t, 86, 365, 3)*env(t-.004, .102*weight, .004)
    x += 1.04*noise(t, 45, 122, 3)*env(t-.006, .19*weight, .009)
    # Uneven outdoor reflections cool and spread with distance.
    for delay, gain, band in [(.048,.48,650),(.113,.39,425),(.204,.29,280),(.36,.20,190)]:
        x += gain*noise(t, 48, band, 3)*env(t-delay*weight, .155*weight, .009)
    if rumble:
        # Tumbling masonry and buckling metal are dull, irregular impacts.
        for dt in np.sort(rng.uniform(.09, duration*.66, rumble)):
            tt = time(.48)
            hit = noise(tt, 65, rng.uniform(170,460), 3)*env(tt,.091,.005)
            hit += .42*noise(tt, 220, rng.uniform(550,1540), 3)*env(tt,.026,.002)
            add(x,dt,rng.uniform(.15,.43)*np.exp(-dt/duration*1.6)*hit)
    x += .34*noise(t, 37, 145, 3)*env(t-.058, duration*.215, .065)
    # Avoid hard clipping and keep the reflections darker than the onset.
    store(name, x, peak, duration*.73, .24, warm=True)


def volley(name, count, gap, bass, peak):
    t = time(1.13+gap*count)
    x = np.zeros_like(t)
    for n in range(count):
        q = time(.61)
        crack = .71*noise(q, 900, 10800)*env(q,.012,.00024)
        crack += noise(q,175,1450)*env(q,.037,.0002)
        crack += chirp(q,bass*3,bass,.011)*env(q,.058,.0006)
        crack += .33*noise(q,90,600)*env(q-.035,.095)
        add(x, n*gap + rng.uniform(0,.01), crack)
    store(name, x, peak, .88, .33)


def cue(name, notes, length, peak=.34, mech=0):
    t = time(length)
    x = np.zeros_like(t)
    for start, freq, gain, fall in notes:
        q = t-start
        x += gain * env(q,fall,.004) * (np.sin(tau*freq*q)+
                .26*np.sin(tau*freq*2.002*q)+.07*np.sin(tau*freq*3.1*q))
    if mech:
        x += mech*noise(t,500,6300)*env(t,.014,.00014)
        x += .35*mech*noise(t,680,3600)*env(t-.033,.024)
        x += .5*mech*noise(t,150,490)*env(t-.017,.035)
    store(name, x, peak, .29, .145)


impact('cannon', .78, 1.31, 0, .84)
impact('impact', .61, 1.08, 0, .68)
impact('wreck', 1.14, 2.45, 7, .85)
impact('collapse', 1.46, 3.08, 22, .89)
# Separate the other 18 cues from changes in the explosion random stream.
# This is the PCG64 position used for the first volley in the original bank.
rng = np.random.default_rng(74443)
rng.bit_generator.advance(4329123)
volley('burst', 3, .083, 141, .54)
volley('autocannon', 2, .119, 96, .65)
t = time(1.4)
whoosh = noise(t,145,1050)*env(t,.22,.038)+.27*noise(t,2300,6400)*env(t,.13,.021)
whoosh += .4*chirp(t,680,156,.22)*env(t,.15,.035)
store('launch',whoosh,.56,.67,.26)
cue('ui',[(0,370,1,.022),(.018,1260,.23,.015)],.19,.25,.49)
cue('select',[(0,520,.7,.035),(.028,790,.55,.033)],.24,.33,.31)
cue('order',[(0,840,.5,.026),(.058,566,.7,.043)],.28,.29,.26)
cue('ready',[(0,330,.7,.12),(.088,495,.72,.126),(.151,660,.48,.15)],.83,.33,.62)
cue('research',[(0,392,.6,.18),(.087,587,.52,.2),(.17,784,.48,.2),(.26,988,.43,.28)],1.35,.32)
cue('deny',[(0,170,.7,.065),(.12,137,.7,.071)],.45,.31,.29)
cue('income',[(0,1300,.3,.04),(.06,1760,.19,.085)],.46,.17,.23)
cue('done',[(0,164,.8,.18),(.15,330,.65,.13),(.23,440,.47,.14)],.93,.44,1.3)
cue('scan',[(0,1120,.4,.16),(.27,1120,.18,.17),(.54,1120,.11,.21)],1.42,.27)
cue('heal',[(0,495,.45,.16),(.096,590,.42,.18),(.16,740,.36,.19)],1.02,.27)
cue('win',[(0,146.83,.62,.78),(.18,220,.61,.8),(.39,293.66,.47,.7),(.42,370,.33,.9),(.49,440,.44,.84),(.69,587.33,.27,.68)],3.22,.44)
cue('lose',[(0,196,.68,.46),(.23,146.83,.5,.52),(.47,116.54,.6,.76),(.5,87.31,.61,.91)],3.31,.42)
t = time(4.5)
phase = tau*(35*t+.43*np.sin(2.42*t)+.18*np.sin(6.6*t))
motor = sum(np.sin(n*phase+.3*n)*a for n,a in enumerate([0,.44,.7,.5,.23,.14,.08]))
motor += noise(t,50,360)*(.5+.18*np.sin(phase))
motor += noise(t,620,4500)*(.09+.06*np.sin(phase*.4))
for dt in np.arange(0,4.35,.094):
    q = time(.083)
    add(motor,dt+rng.uniform(.0,.014),.47*noise(q,450,3500)*env(q,.014))
store('engine',motor,.35,loop=True)
t = time(4.5)
rotor = noise(t,38,245)*(.61+.38*np.sin(tau*16*t)) + .29*noise(t,530,3600)
rotor += .36*np.sin(2*tau*(68*t+.12*np.sin(t*5))) + .15*np.sin(tau*431*t)
store('rotor',rotor,.32,loop=True)
t = time(8.5)
wind = noise(t,70,485)*(.37+.14*np.sin(t*1.52))
wind += .13*noise(t,720,4000)*(.8+.41*np.sin(t*2.03))
store('wind',wind,.19,loop=True)

raw = np.vstack(parts+[np.zeros((4410,2))]).astype('<f4')
mp3 = subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-f','f32le',
    '-ar',str(SR),'-ac','2','-i','pipe:0','-c:a','libmp3lame','-q:a','3',
    '-f','mp3','pipe:1'],input=raw.tobytes(),stdout=subprocess.PIPE,check=True).stdout
# MP3 over a pipe has no gapless metadata. Account for the encoder delay.
for span in bank.values():
    span[0] = round(span[0]+1105/SR,6)
out=Path(__file__).resolve().parents[1]/'assets/soundbank.js'
out.write_text('// Original effects. Regenerate with scripts/soundbank.py.\n'+
    'globalThis.RRBank='+json.dumps({'spans':bank,'mp3':base64.b64encode(mp3).decode()},separators=(',',':'))+';\n')
print(f'{len(bank)} cues, {len(raw)/SR:.2f} seconds, {out.stat().st_size} bytes')

