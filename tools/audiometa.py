"""Narration timing: for every mp3 in audio/ that has a clip in tools/src, write tools/audio_words/<clip>.json
([[start, end, word], ...], one entry per whitespace token of the clip text, in order).
No ffmpeg here: the mp3 duration is read by walking MP3 frames; word times are the characters of each word
spread over the duration, with fixed pauses after sentence ends (. ? !), colons and commas.
Usage: python tools/audiometa.py [clip-id ...]   (default: every mp3 in audio/)"""
import json, re, struct, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'src'
OUT = ROOT / 'tools' / 'audio_words'
BR = {1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]}
SR = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}
PAUSE = {'.': .45, '?': .45, '!': .45, ':': .3, ';': .3, ',': .15}

def mp3_duration(path):
    b = pathlib.Path(path).read_bytes(); i = 0
    if b[:3] == b'ID3':
        i = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127))
    t = 0.0; n = len(b)
    while i + 4 <= n:
        h = struct.unpack('>I', b[i:i + 4])[0]
        if (h >> 21) != 0x7FF: i += 1; continue
        ver = (h >> 19) & 3; lay = (h >> 17) & 3; bri = (h >> 12) & 15; sri = (h >> 10) & 3; pad = (h >> 9) & 1
        if ver == 1 or lay != 1 or bri in (0, 15) or sri == 3: i += 1; continue
        mpeg1 = ver == 3
        br = BR[1 if mpeg1 else 2][bri] if False else None
        # layer III bitrate tables
        l3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] if mpeg1 else [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
        br = l3[bri] * 1000; sr = SR[ver][sri]
        spf = 1152 if mpeg1 else 576
        size = (144 if mpeg1 else 72) * br // sr + pad
        t += spf / sr; i += size
    return t

def clip_texts():
    d = {}
    for p in SRC.glob('lesson-*.json'):
        try: j = json.loads(p.read_text(encoding='utf8'))
        except Exception: continue
        num = re.match(r'lesson-(\d+)\.(\d+)-', p.name)
        for c in j.get('clips', []):
            d[f'calch-{num[1]}-{num[2]}-{c["slug"]}'] = [s['say'] for s in c['steps']]
    for p in SRC.glob('module-*-challenge.json'):
        j = json.loads(p.read_text(encoding='utf8'))
        if j.get('clip'):
            d[f'{j["key"]}-{j["clip"]["slug"]}'] = [s['say'] for s in j['clip']['steps']]
    return d

def words_for(text, dur):
    toks = re.findall(r'\S+', text)
    pauses = [PAUSE.get(t[-1], 0) for t in toks]
    chars = sum(len(t) + 1 for t in toks)
    c = max(dur - .3 - sum(pauses[:-1]), .1) / chars
    out, t = [], 0.0
    for tok, p in zip(toks, pauses):
        e = t + (len(tok) + 1) * c
        out.append([round(t, 2), round(e - .05, 2), tok]); t = e + p
    return out

def main(ids):
    texts = clip_texts(); OUT.mkdir(exist_ok=True)
    ids = ids or sorted(p.stem for p in (ROOT / 'audio').glob('*.mp3'))
    for cid in ids:
        if cid not in texts: print('no clip text for', cid); continue
        dur = mp3_duration(ROOT / 'audio' / (cid + '.mp3'))
        w = words_for(' '.join(texts[cid]), dur)
        (OUT / (cid + '.json')).write_text(json.dumps(w, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
        print(f'{cid}: {dur:.2f}s, {len(w)} words')

if __name__ == '__main__':
    main(sys.argv[1:])
