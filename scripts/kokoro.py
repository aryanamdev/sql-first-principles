"""Record every narration line with Kokoro (local, free) into public/voice/.

    npm run voice:lines                      # writes voice-lines.json
    ~/.cache/kokoro/venv/bin/python scripts/kokoro.py [--voice af_heart] [--keep]

Needs `pip install kokoro-onnx soundfile numpy` in that venv, ffmpeg, and these two files in ~/.cache/kokoro
(from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0):
  kokoro-v1.0.onnx   the full-precision model: the int8 one sounds noticeably rougher and is no faster
  voices-v1.0.bin
Only missing lines are recorded, so reruns are cheap. Changing a line changes its key and re-records it.
--keep leaves clips no line uses any more in place (useful while scripts are still being edited).
"""
import argparse, json, os, re, subprocess
import numpy as np
from kokoro_onnx import Kokoro

args = argparse.ArgumentParser()
args.add_argument('--voice', default='af_heart')
args.add_argument('--keep', action='store_true')
args.add_argument('--part', default='1/1', help='record one share of the lines, e.g. 1/2, so two processes can split the work')
args = args.parse_args()

# How to say things the model would otherwise misread. Checked in order, whole words only, case-sensitive.
SAY = [
    (r'PostgreSQL', 'Postgres'), (r'JSONB', 'Jason B'), (r'JSON', 'Jason'), (r'UPI', 'U P I'), (r'DAU', 'D A U'),
    (r'NULLs', 'nulls'), (r'NULL', 'null'), (r'ILIKE', 'I like'), (r'A/B', 'A B'), (r'SELECT', 'select'), (r'CTEs', 'C T Es'),
    (r'[Ii]dempotency', 'eye-dem-poten-see'), (r'[Ii]dempotent', 'eye-dem-potent'), (r'PACELC', 'pack-elk'),
    (r'lakhs?', 'lack'), (r'Aarav', 'Aarov'), (r'nginx', 'engine X'), (r'CORS', 'cores'), (r'KeyError', 'key error'), (r'SUMIFS', 'sum ifs'), (r'VLOOKUP', 'V lookup'), (r'NIST', 'nist'), (r'B-tree', 'B tree'), (r'OAuth', 'oh-auth'), (r'e\.g\.', 'for example'),
]
SAY = [(re.compile(rf'(?<![\w-]){a}(?![\w-])'), b) for a, b in SAY]
SAY += [(re.compile(a), b) for a, b in [
    (r'(?<![\w-])ids(?![\w-])', 'I Ds'), (r'(?<![\w-])id(?![\w-])', 'I D'), (r'\bDESC\b', 'descending'), (r'\bdesc\b', 'descending'),
    (r'(?<=[a-z])\.(?=[a-z])', ' '), (r' ?÷ ?', ' divided by '), (r' ?= ?', ' equals '), (r' ?\+ ?', ' plus '), (r'%', ' percent'), (r'≥', ' at least '),
    (r'true ?/ ?false', 'true or false'), (r'…', ', '), (r'\((?:format )?YYYY-MM-DD\)', ''),
]]
RUPEES = re.compile(r'₹\s?([\d,.]*\d)')

def spoken(text):
    text = RUPEES.sub(r'\1 rupees', text)
    for pat, to in SAY: text = pat.sub(to, text)
    return text

def pace(text):
    """Short lines are punchlines and get room; long explanations keep moving."""
    n = len(text.split())
    return 0.92 if n <= 8 else 0.96 if n <= 30 else 0.99

home = os.path.expanduser('~/.cache/kokoro')
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = os.path.join(root, 'public', 'voice')
os.makedirs(out, exist_ok=True)
manifest_path = os.path.join(out, 'manifest.json')
manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}
lines = json.load(open(os.path.join(root, 'voice-lines.json')))
tts = Kokoro(os.path.join(home, 'kokoro-v1.0.onnx'), os.path.join(home, 'voices-v1.0.bin'))

def save():
    # Built from the files on disk, so parallel runs can't overwrite each other's entries.
    manifest.update({f[:-4]: f for f in os.listdir(out) if f.endswith('.mp3')})
    json.dump(manifest, open(manifest_path + f'.{part}', 'w'), indent=0)
    os.replace(manifest_path + f'.{part}', manifest_path)

part, parts = map(int, args.part.split('/'))
todo = [l for i, l in enumerate(lines) if i % parts == part - 1 and not (l['key'] in manifest or os.path.exists(os.path.join(out, l['key'] + '.mp3')))]
for n, line in enumerate(todo, 1):
    samples, rate = tts.create(spoken(line['text']), voice=args.voice, speed=pace(line['text']), lang='en-us')
    # Same loudness for every clip, so scenes don't jump in volume.
    rms = float(np.sqrt(np.mean(samples ** 2))) or 1.0
    samples = samples * min(0.075 / rms, 0.97 / float(np.max(np.abs(samples)) or 1.0))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-',
                    '-b:a', '48k', '-f', 'mp3', os.path.join(out, line['key'] + '.part')], input=samples.astype('<f4').tobytes(), check=True)
    os.replace(os.path.join(out, line['key'] + '.part'), os.path.join(out, line['key'] + '.mp3'))
    manifest[line['key']] = line['key'] + '.mp3'
    if n % 10 == 0 or n == len(todo):
        save()
        print(f'{n}/{len(todo)}', flush=True)

if not args.keep:  # drop clips no line uses any more
    keep = {l['key'] for l in lines}
    for k in [k for k in manifest if k not in keep]:
        os.remove(os.path.join(out, manifest.pop(k)))
save()
print(f'done: {len(todo)} recorded, {len(manifest)} clips')
