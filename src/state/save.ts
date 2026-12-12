import type { Cor, Forma, Nivel } from '../content/dificuldade';

export const VERSAO_SAVE = 1;
export const CHAVE_SAVE = 'cancaoCastelo.v1';

export type FaseId = 'jardim' | 'ponte' | 'lago' | 'bosque' | 'festa';
export const FASES: FaseId[] = ['jardim', 'ponte', 'lago', 'bosque', 'festa'];

/** Motivos musicais coletados em cada fase; viram as camadas da festa. */
export interface Motivos {
  flores: Cor[]; // sequência de flores escolhidas → sino
  encaixes: Forma[]; // ordem dos encaixes → madeira
  patinhos: number; // quantidade → percussão de água
  eco: number[]; // índices 0..2 (grave, médio, agudo) → cogumelos
}

export interface Preferencias {
  volume: number; // 0..1
  legendas: boolean;
  movimentoReduzido: boolean;
}

export interface Save {
  v: number;
  fase: FaseId | 'mapa' | 'final';
  concluidas: FaseId[];
  /** Objetivos parciais da fase em andamento (ex.: patinhos já encontrados). */
  objetivos: Record<string, unknown>;
  instrumentos: FaseId[];
  motivos: Motivos;
  ajuda: Nivel;
  prefs: Preferencias;
  introVista: boolean;
  musicaSalva: boolean;
  atualizadoEm: number;
}

export function saveNovo(reduzido = false): Save {
  return {
    v: VERSAO_SAVE,
    fase: 'jardim',
    concluidas: [],
    objetivos: {},
    instrumentos: [],
    motivos: { flores: [], encaixes: [], patinhos: 0, eco: [] },
    ajuda: 1,
    prefs: { volume: 0.8, legendas: true, movimentoReduzido: reduzido },
    introVista: false,
    musicaSalva: false,
    atualizadoEm: 0
  };
}

const CORES: Cor[] = ['vermelha', 'amarela', 'azul'];
const FORMAS: Forma[] = ['circulo', 'quadrado', 'triangulo'];
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = <T>(x: unknown, ok: readonly T[], max: number): T[] =>
  Array.isArray(x) ? (x.filter((i) => ok.includes(i as T)) as T[]).slice(0, max) : [];

const inteiro = (x: unknown, min: number, max: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max ? x : null;
const ints = (x: unknown, max: number, n: number): number[] =>
  Array.isArray(x) ? x.filter((i) => inteiro(i, 0, max) !== null).slice(0, n) as number[] : [];
const textos = (x: unknown, n: number): string[] =>
  Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string' && i.length < 40).slice(0, n) : [];

/** Progresso parcial por fase: só passa o que tem o formato que cada cena espera; o resto é descartado. */
export function validarObjetivos(o: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObj(o)) return out;
  const j = o.jardim;
  if (isObj(j)) out.jardim = { abertas: lista<Cor>(j.abertas, CORES, 3), notas: lista<Cor>(j.notas, CORES, 8), pedido: inteiro(j.pedido, 0, 8) ?? 0, seq: inteiro(j.seq, 0, 8) ?? 0, fezPrimeira: j.fezPrimeira === true };
  const p = o.ponte;
  if (isObj(p)) out.ponte = { ordem: lista<Forma>(p.ordem, FORMAS, 8), cheias: [...new Set(ints(p.cheias, 7, 8))] };
  const l = o.lago;
  if (isObj(l)) out.lago = { achados: [...new Set(textos(l.achados, 5))], lirios: [...new Set(textos(l.lirios, 5))] };
  const b = o.bosque;
  if (isObj(b)) out.bosque = { rodada: inteiro(b.rodada, 0, 8) ?? 0, aprendido: ints(b.aprendido, 2, 8) };
  const f = o.festa;
  if (isObj(f)) out.festa = { ouvidos: lista(f.ouvidos, ['sino', 'madeira', 'agua', 'cogumelo'] as const, 4) };
  return out;
}

/** Recupera qualquer coisa vinda do armazenamento. Nunca lança; campos inválidos voltam ao padrão. */
export function restaurar(bruto: unknown, reduzido = false): Save {
  const base = saveNovo(reduzido);
  let d: unknown = bruto;
  if (typeof d === 'string') {
    try { d = JSON.parse(d); } catch { return base; }
  }
  if (!isObj(d)) return base;
  if (typeof d.v === 'number' && d.v > VERSAO_SAVE) return base; // versão futura desconhecida
  const s = base;
  s.concluidas = lista<FaseId>(d.concluidas, FASES, 5);
  s.instrumentos = lista<FaseId>(d.instrumentos, FASES, 5);
  const fasesValidas = [...FASES, 'mapa', 'final'] as const;
  s.fase = fasesValidas.includes(d.fase as FaseId) ? (d.fase as Save['fase']) : s.concluidas.length ? 'mapa' : 'jardim';
  s.objetivos = validarObjetivos(d.objetivos);
  if (isObj(d.motivos)) {
    const m = d.motivos;
    s.motivos.flores = lista<Cor>(m.flores, CORES, 8);
    s.motivos.encaixes = lista<Forma>(m.encaixes, FORMAS, 8);
    const p = Number(m.patinhos);
    s.motivos.patinhos = Number.isFinite(p) ? Math.max(0, Math.min(5, Math.round(p))) : 0;
    s.motivos.eco = lista<number>(m.eco, [0, 1, 2], 8);
  }
  s.ajuda = ([1, 2, 3] as const).includes(d.ajuda as Nivel) ? (d.ajuda as Nivel) : 1;
  if (isObj(d.prefs)) {
    const v = Number(d.prefs.volume);
    s.prefs.volume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : base.prefs.volume;
    s.prefs.legendas = typeof d.prefs.legendas === 'boolean' ? d.prefs.legendas : true;
    s.prefs.movimentoReduzido = typeof d.prefs.movimentoReduzido === 'boolean' ? d.prefs.movimentoReduzido : reduzido;
  }
  s.introVista = d.introVista === true;
  s.musicaSalva = d.musicaSalva === true;
  s.atualizadoEm = Number(d.atualizadoEm) || 0;
  // Coerência: fase concluída implica instrumento conquistado.
  for (const f of s.concluidas) if (!s.instrumentos.includes(f) && f !== 'festa') s.instrumentos.push(f);
  return s;
}

export interface Armazenamento { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export class Gravador {
  dados: Save;
  constructor(private store: Armazenamento | null, reduzido = false) {
    let bruto: string | null = null;
    try { bruto = store?.getItem(CHAVE_SAVE) ?? null; } catch { bruto = null; }
    this.dados = bruto ? restaurar(bruto, reduzido) : saveNovo(reduzido);
  }
  salvar(): void {
    this.dados.atualizadoEm = Date.now();
    try { this.store?.setItem(CHAVE_SAVE, JSON.stringify(this.dados)); } catch { /* armazenamento cheio ou bloqueado: segue jogando */ }
  }
  /** Conclui a fase: só aqui o motivo musical da fase é substituído. */
  concluir(fase: FaseId, motivo: Partial<Motivos>): void {
    Object.assign(this.dados.motivos, motivo);
    if (!this.dados.concluidas.includes(fase)) this.dados.concluidas.push(fase);
    if (fase !== 'festa' && !this.dados.instrumentos.includes(fase)) this.dados.instrumentos.push(fase);
    delete this.dados.objetivos[fase];
    this.salvar();
  }
  liberada(fase: FaseId): boolean {
    const i = FASES.indexOf(fase);
    return i === 0 || FASES.slice(0, i).every((f) => this.dados.concluidas.includes(f)) || this.dados.concluidas.includes(fase);
  }
  proxima(): FaseId | null {
    return FASES.find((f) => !this.dados.concluidas.includes(f)) ?? null;
  }
}
