#!/usr/bin/env python3
"""Gera as falas do jogo como MP3 locais a partir do roteiro (src/content/pt-BR/falas.ts).

Voz base: Piper (MIT) com o modelo pt-BR "edresson-low" (dados: TTS-Portuguese-Corpus, CC BY 4.0).
Cada personagem recebe tom, ritmo e expressividade próprios definidos em src/content/elenco.ts.
Nenhuma voz real é clonada. Estas falas são provisórias até a gravação com atores (docs/ROTEIRO.md).

Uso: python3 tools/gerar_vozes.py --modelo /caminho/pt-br-edresson-low.onnx
"""
import argparse, os, re, subprocess, sys, tempfile, wave, json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
VOGAIS = set('aeiouɐɛɔəɪʊæøœɑɒɜɞɘɵɤɯʌʏy')
NASAIS = set('nmŋɲ')


def ler_roteiro():
    txt = (RAIZ / 'src/content/pt-BR/falas.ts').read_text(encoding='utf-8')
    return re.findall(r"f\('([^']+)', '([a-z]+)', '([^']+)'", txt)


def ler_elenco():
    txt = (RAIZ / 'src/content/elenco.ts').read_text(encoding='utf-8')
    out = {}
    for pid, s, d, e in re.findall(r"(\w+): \{\s*id: '\w+'.*?voz: \{ semitons: ([\d.-]+), duracao: ([\d.]+), expressividade: ([\d.]+)", txt, re.S):
        out[pid] = dict(semitons=float(s), duracao=float(d), expressividade=float(e))
    return out


def nasalizar(fonemas):
    """O modelo não conhece o til combinante; troca a nasalidade por um /ŋ/ leve no fim do grupo vocálico."""
    out, i, pendente = [], 0, False
    while i < len(fonemas):
        p = fonemas[i]
        if p == '̃':
            pendente = True
            i += 1
            continue
        out.append(p)
        if pendente:
            nxt = next((q for q in fonemas[i + 1:] if q not in ('̃', 'ˈ', 'ˌ')), None)
            if nxt is None or (nxt not in VOGAIS):
                if nxt not in NASAIS:
                    out.append('ŋ')
                pendente = False
        i += 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--modelo', required=True)
    ap.add_argument('--saida', default=str(RAIZ / 'public/assets/voz'))
    ap.add_argument('--so', default='')
    a = ap.parse_args()
    from piper_tts import PiperVoice  # pip install piper-tts
    voz = PiperVoice.load(a.modelo)
    sr = voz.config.sample_rate
    elenco = ler_elenco()
    os.makedirs(a.saida, exist_ok=True)
    manifesto = {}
    for fid, quem, texto in ler_roteiro():
        if a.so and not fid.startswith(a.so):
            continue
        cfg = elenco[quem]
        frases = voz.phonemize(texto.replace('…', ','))
        partes = []
        for fr in frases:
            ids = voz.phonemes_to_ids(nasalizar(fr))
            from piper_tts import SynthesisConfig
            sc = SynthesisConfig(length_scale=cfg['duracao'], noise_scale=0.5 + 0.4 * cfg['expressividade'], noise_w_scale=0.6 + 0.4 * cfg['expressividade'])
            audio = voz.phoneme_ids_to_audio(ids, sc)
            partes.append(audio)
        import numpy as np
        pausa = np.zeros(int(sr * (0.35 if quem == 'tel' else 0.2)), dtype=np.float32)
        sinal = np.concatenate([np.concatenate([p, pausa]) for p in partes])
        sinal = sinal / max(1e-6, float(np.max(np.abs(sinal)))) * 0.9
        with tempfile.TemporaryDirectory() as tmp:
            w = Path(tmp) / 'f.wav'
            with wave.open(str(w), 'wb') as wf:
                wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
                wf.writeframes((sinal * 32767).astype('<i2').tobytes())
            fator = 2 ** (cfg['semitons'] / 12)
            filtro = (f"aresample=44100,rubberband=pitch={fator:.4f}:formant=shifted:pitchq=quality:transients=smooth,"
                      "highpass=f=90,equalizer=f=3200:t=q:w=1.2:g=3,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,"
                      "loudnorm=I=-18:TP=-2:LRA=9,afade=t=in:d=0.02")
            dest = Path(a.saida) / f'{fid}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(w), '-af', filtro, '-ac', '1', '-ar', '44100',
                            '-c:a', 'libmp3lame', '-b:a', '64k', str(dest)], check=True)
        manifesto[fid] = round(len(sinal) / sr, 2)
        print(f'{fid:24s} {quem:9s} {manifesto[fid]:5.2f}s  {texto}')
    (Path(a.saida) / 'duracoes.json').write_text(json.dumps(manifesto, indent=1, ensure_ascii=False))


if __name__ == '__main__':
    sys.exit(main())
