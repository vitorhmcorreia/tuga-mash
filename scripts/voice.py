"""Records every spoken line with Piper (voice pt_PT tugão, dataset CC0) and gives each person their own pitch and pace.
Usage: bun scripts/lines.ts > lines.json && python scripts/voice.py <model.onnx> lines.json public/voice
Needs: pip install piper-tts, and ffmpeg."""
import hashlib, json, os, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from piper import PiperVoice, SynthesisConfig

model, lines, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
voice = PiperVoice.load(model)
# pitch (also moves the formants, so people get smaller or bigger), pace, extra filters
WHO = {
    'avo': (1.33, 1.02, 'tremolo=f=6.5:d=0.16'), 'amilcar': (0.93, 0.98, ''), 'fernanda': (1.42, 1.12, 'acompressor=threshold=0.1:ratio=6:makeup=2'), 'jean': (1.08, 1.12, ''),
    'celeste': (1.24, 1.0, ''), 'jaquim': (0.86, 0.9, 'tremolo=f=5.5:d=0.25'), 'chico': (0.9, 0.76, ''), 'gary': (1.0, 1.02, ''), 'rei': (1.12, 0.95, 'aecho=0.8:0.6:70|130:0.3|0.18'),
}
FEEL = {'wow': (1.07, 1.08), 'angry': (1.04, 1.1), 'sad': (0.95, 0.9), 'sleepy': (0.96, 0.85), 'worry': (1.02, 1.0), 'happy': (1.03, 1.04), 'idle': (1, 1)}
jobs = []
for l in json.load(open(lines)):
    wav = os.path.join(out, l['id'] + '.wav')
    with wave.open(wav, 'wb') as f:
        voice.synthesize_wav(l['text'], f, syn_config=SynthesisConfig(noise_scale=0.6, noise_w_scale=0.75, length_scale=1.0))
    rate = wave.open(wav).getframerate()
    (p, s, x), (fp, fs) = WHO[l['who']], FEEL[l['feel']]
    p, s = p * fp, s * fs
    af = f"silenceremove=start_periods=1:start_threshold=-48dB,asetrate={int(rate * p)},aresample=44100,atempo={s / p:.4f},highpass=f=90" + (',' + x if x else '') + ',areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100,apad=pad_dur=0.06'
    jobs.append((wav, os.path.join(out, l['id'] + '.mp3'), af))
def run(j):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', j[0], '-af', j[2], '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '56k', j[1]], check=True)
    os.remove(j[0])
with ThreadPoolExecutor(3) as ex: list(ex.map(run, jobs))
ids = sorted(f[:-4] for f in os.listdir(out) if f.endswith('.mp3'))
# The mark after each name changes with the sound, so that players who already have the old one fetch the new one
json.dump({i: hashlib.md5(open(os.path.join(out, i + '.mp3'), 'rb').read()).hexdigest()[:8] for i in ids}, open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':'))
print(len(ids), 'lines,', sum(os.path.getsize(os.path.join(out, i + '.mp3')) for i in ids) // 1024, 'KB')
