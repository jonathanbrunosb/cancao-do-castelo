#!/usr/bin/env python3
"""Recorta as ilustrações do responsável (turma.png, itens.png, vale.png) em sprites com transparência limpa.

Uso: python3 tools/preparar_arte.py --origem legado/jogo --saida public/assets/arte [--vale caminho/vale.png]
"""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage


def limpar(rgba, corte, inclinacao):
    a = rgba[..., 3].astype(np.float32) / 255
    a = np.clip(a * inclinacao - corte, 0, 1)
    mask = a > 0.05
    lab, n = ndimage.label(mask)
    if n:
        tam = ndimage.sum(mask, lab, range(1, n + 1))
        maior = tam.max()
        keep = np.isin(lab, [i + 1 for i, t in enumerate(tam) if t >= maior * 0.08])
        a = a * keep
    a = ndimage.gaussian_filter(a, 0.6)
    out = rgba.copy()
    out[..., 3] = (np.clip(a, 0, 1) * 255).astype(np.uint8)
    return out


def recortar(img, cols, rows, corte, inclinacao, nomes, saida, alvo_alt):
    arr = np.array(img.convert('RGBA'))
    h, w = arr.shape[:2]
    cw, ch = w // cols, h // rows
    for r in range(rows):
        for c in range(cols):
            nome = nomes[r][c]
            if not nome:
                continue
            cel = limpar(arr[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw], corte, inclinacao)
            ys, xs = np.where(cel[..., 3] > 10)
            cel = cel[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]
            im = Image.fromarray(cel)
            if alvo_alt and im.height > alvo_alt:
                im = im.resize((round(im.width * alvo_alt / im.height), alvo_alt), Image.LANCZOS)
            im.save(saida / f'{nome}.png', optimize=True)
            print(nome, im.size)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--origem', required=True)
    ap.add_argument('--saida', required=True)
    ap.add_argument('--vale')
    a = ap.parse_args()
    o, s = Path(a.origem), Path(a.saida)
    s.mkdir(parents=True, exist_ok=True)
    turma = [[f'{k}-andar-1', f'{k}-lado', f'{k}-andar-2', f'{k}-frente'] for k in ('gigi', 'joaquim', 'tel')]
    recortar(Image.open(o / 'turma.png'), 4, 3, 2.4, 3.5, turma, s, 380)
    itens = [['patinho', 'vitoria-regia', 'bibi'], ['cogumelo-roxo', 'cogumelo-vermelho', 'cogumelo-azul'], ['sino-laco', 'xilofone', 'girassol']]
    recortar(Image.open(o / 'itens.png'), 3, 3, 1.6, 3.0, itens, s, 360)
    vale = Image.open(a.vale or o / 'vale.png').convert('RGB')
    vale.save(s / 'vale.jpg', quality=86, optimize=True, progressive=True)
    print('vale', vale.size)


if __name__ == '__main__':
    main()
