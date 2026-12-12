import type { Forma } from '../content/dificuldade';

/** Correspondência de formas: uma peça só encaixa no contorno igual. */
export function encaixa(peca: Forma, cavidade: Forma): boolean {
  return peca === cavidade;
}

/** Com ajuda alta e uma única cavidade compatível, um toque basta. */
export function destinoAutomatico(peca: Forma, livres: Forma[], toqueUnico: boolean): number | null {
  const idx = livres.map((c, i) => (encaixa(peca, c) ? i : -1)).filter((i) => i >= 0);
  return toqueUnico && idx.length === 1 ? idx[0] : null;
}

/** Contagem única por ID: tocar de novo não conta em dobro. */
export class Contador {
  private vistos = new Set<string>();
  constructor(iniciais: string[] = []) { iniciais.forEach((i) => this.vistos.add(i)); }
  /** Retorna o novo total quando o ID é inédito, ou null se já foi contado. */
  contar(id: string): number | null {
    if (this.vistos.has(id)) return null;
    this.vistos.add(id);
    return this.vistos.size;
  }
  get total(): number { return this.vistos.size; }
  get ids(): string[] { return [...this.vistos]; }
}

/** Sequência do eco: mantém o trecho acertado; erro não apaga progresso. */
export class Sequencia {
  pos = 0;
  constructor(public alvo: number[]) {}
  tocar(n: number): 'certo' | 'completo' | 'erro' {
    if (this.alvo[this.pos] !== n) return 'erro';
    this.pos++;
    return this.pos >= this.alvo.length ? 'completo' : 'certo';
  }
  get esperado(): number { return this.alvo[this.pos]; }
}

/** Gera alvos determinísticos a partir de uma semente (para o eco e a sequência de cores). */
export function sequenciaDeterministica(n: number, semente: number, max = 3): number[] {
  let s = (semente * 9301 + 49297) % 233280;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    let v = Math.floor((s / 233280) * max);
    if (i > 0 && v === out[i - 1]) v = (v + 1) % max; // evita repetir o mesmo som seguido
    out.push(v);
  }
  return out;
}
