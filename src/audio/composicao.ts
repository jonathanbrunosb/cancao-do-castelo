import type { Cor, Forma } from '../content/dificuldade';
import type { Motivos } from '../state/save';

/** Ré maior pentatônico: ré, mi, fá♯, lá, si (MIDI). */
export const PENTA = [62, 64, 66, 69, 71];
export const BPM = 88;
export const BPM_TARTARUGA = 66;
export const PASSOS = 16; // colcheias em dois compassos de 4/4

export type Instrumento = 'sino' | 'madeira' | 'agua' | 'cogumelo' | 'base';
export const CAMADAS: Exclude<Instrumento, 'base'>[] = ['sino', 'madeira', 'agua', 'cogumelo'];

export interface Nota { passo: number; inst: Instrumento; midi: number; vel: number }

export const NOTA_FLOR: Record<Cor, number> = { vermelha: 74, amarela: 78, azul: 81 }; // ré5, fá♯5, lá5
export const NOTA_FORMA: Record<Forma, number> = { circulo: 69, quadrado: 64, triangulo: 71 }; // lá4, mi4, si4
export const NOTA_COGUMELO = [57, 62, 66]; // grave (lá3), médio (ré4), agudo (fá♯4)
export const NOTA_AGUA = [86, 83, 90, 88, 81]; // gotas agudas dentro da escala

/** Posições fixas por camada: cada instrumento tem seu lugar e sobram pausas. */
const POS_SINO = [0, 4, 8, 12];
const POS_MADEIRA = [2, 6, 10, 14];
const POS_AGUA = [3, 11, 7, 15, 13];
const POS_COGUMELO = [1, 5, 9, 13];

/** Padrões usados quando a criança ainda não coletou nada (nenhuma combinação falha). */
export const PADRAO: Motivos = { flores: ['amarela'], encaixes: ['circulo'], patinhos: 2, eco: [0, 1, 2] };

function ciclo<T>(xs: T[], n: number): T[] {
  return Array.from({ length: n }, (_, i) => xs[i % xs.length]);
}

/**
 * Gera o loop de dois compassos a partir dos motivos coletados.
 * Função pura e determinística: mesmas escolhas → mesma música.
 */
export function compor(m: Motivos, camadas: readonly Instrumento[] = CAMADAS): Nota[] {
  const notas: Nota[] = [];
  const flores = (m.flores.length ? m.flores : PADRAO.flores).slice(-4);
  const encaixes = m.encaixes.length ? m.encaixes.slice(0, 4) : PADRAO.encaixes;
  const patos = m.patinhos > 0 ? Math.min(5, m.patinhos) : PADRAO.patinhos;
  const eco = (m.eco.length ? m.eco : PADRAO.eco).slice(-4);

  if (camadas.includes('sino')) {
    // Sequência das flores nos tempos fortes; com menos de 4 flores, sobra pausa.
    flores.forEach((c, i) => notas.push({ passo: POS_SINO[i], inst: 'sino', midi: NOTA_FLOR[c], vel: i === 0 ? 0.9 : 0.75 }));
  }
  if (camadas.includes('madeira')) {
    ciclo(encaixes, 4).forEach((f, i) => notas.push({ passo: POS_MADEIRA[i], inst: 'madeira', midi: NOTA_FORMA[f], vel: 0.7 }));
  }
  if (camadas.includes('agua')) {
    for (let i = 0; i < patos; i++) notas.push({ passo: POS_AGUA[i], inst: 'agua', midi: NOTA_AGUA[i], vel: 0.55 });
  }
  if (camadas.includes('cogumelo')) {
    ciclo(eco, 4).forEach((k, i) => notas.push({ passo: POS_COGUMELO[i], inst: 'cogumelo', midi: NOTA_COGUMELO[k] + 12, vel: 0.65 }));
  }
  if (camadas.includes('base')) {
    notas.push({ passo: 0, inst: 'base', midi: 38, vel: 0.5 }, { passo: 8, inst: 'base', midi: 45, vel: 0.45 });
  }
  return notas.sort((a, b) => a.passo - b.passo || a.inst.localeCompare(b.inst));
}

/** Assinatura curta da composição, usada nos testes e no relatório. */
export function assinatura(notas: Nota[]): string {
  return notas.map((n) => `${n.passo}:${n.inst[0]}${n.midi}`).join(' ');
}

/** Duração de uma colcheia em segundos. */
export const colcheia = (bpm: number) => 60 / bpm / 2;

/** Próximo pulso (semínima) a partir de um tempo, para sincronizar uma camada nova. */
export function proximoPulso(agora: number, inicio: number, bpm: number): number {
  const p = 60 / bpm;
  const n = Math.ceil((agora - inicio) / p - 1e-6);
  return inicio + Math.max(0, n) * p;
}
