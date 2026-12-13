"""Record every narration line with Kokoro (local, free) into public/voice/.

    npm run voice:lines                      # writes voice-lines.json
    ~/.cache/kokoro/venv/bin/python scripts/kokoro.py [voice]

Needs kokoro-onnx in that venv, and kokoro-v1.0.int8.onnx + voices-v1.0.bin in ~/.cache/kokoro.
Only missing lines are recorded, so reruns are cheap. Changing a line changes its key and re-records it.
"""
import json, os, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

VOICE = sys.argv[1] if len(sys.argv) > 1 else 'af_heart'
home = os.path.expanduser('~/.cache/kokoro')
root = os.path.join(os.path.dirname(__file__), '..')
out = os.path.join(root, 'public', 'voice')
os.makedirs(out, exist_ok=True)
manifest_path = os.path.join(out, 'manifest.json')
manifest = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {}
lines = json.load(open(os.path.join(root, 'voice-lines.json')))
tts = Kokoro(os.path.join(home, 'kokoro-v1.0.int8.onnx'), os.path.join(home, 'voices-v1.0.bin'))

todo = [l for l in lines if l['key'] not in manifest]
for n, line in enumerate(todo, 1):
    samples, rate = tts.create(line['text'], voice=VOICE, speed=0.95, lang='en-us')
    with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
        sf.write(wav.name, samples, rate)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav.name, '-ac', '1', '-b:a', '48k', os.path.join(out, line['key'] + '.mp3')], check=True)
    manifest[line['key']] = line['key'] + '.mp3'
    if n % 20 == 0 or n == len(todo):
        json.dump(manifest, open(manifest_path, 'w'), indent=0)
        print(f'{n}/{len(todo)}', flush=True)

# Drop clips no line uses any more.
keep = {l['key'] for l in lines}
for k in [k for k in manifest if k not in keep]:
    os.remove(os.path.join(out, manifest.pop(k)))
json.dump(manifest, open(manifest_path, 'w'), indent=0)
print(f'done: {len(todo)} recorded, {len(manifest)} clips')
