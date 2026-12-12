/**
 * Elenco central: associa nome, modelo visual e voz de cada personagem.
 * Para trocar a aparência ou a voz de alguém, altere só este arquivo.
 * A atribuição visual dos meninos é provisória (ver docs/INVENTARIO.md).
 */
export type PersonagemId = 'gigi' | 'joaquim' | 'tel' | 'bibi' | 'narrador';

export interface VozConfig {
  /** Semitons aplicados à voz neural base ao gerar os arquivos (tools/gerar_vozes.py). */
  semitons: number;
  /** Multiplicador de duração da fala (maior = mais devagar). */
  duracao: number;
  /** Variação de entonação do modelo neural (0–1). */
  expressividade: number;
  /** Parâmetros para a voz do aparelho, usada só como reserva. */
  reserva: { pitch: number; rate: number };
}

export interface Personagem {
  id: PersonagemId;
  nome: string;
  modelo: string; // chave do modelo visual em src/game/art
  cor: number; // cor das legendas e destaques
  voz: VozConfig;
  traco: string;
}

export const ELENCO: Record<PersonagemId, Personagem> = {
  gigi: {
    id: 'gigi', nome: 'Gigi', modelo: 'crianca-gigi', cor: 0x2f5fb3,
    voz: { semitons: 6, duracao: 1.0, expressividade: 0.75, reserva: { pitch: 1.35, rate: 0.95 } },
    traco: 'A mais alta. Observa e aponta pistas. Voz clara e curiosa.'
  },
  joaquim: {
    id: 'joaquim', nome: 'Joaquim', modelo: 'crianca-joaquim', cor: 0x1d3557,
    voz: { semitons: 5, duracao: 0.9, expressividade: 0.85, reserva: { pitch: 1.25, rate: 1.05 } },
    traco: 'Inventa ritmos batendo palmas. Voz brincalhona.'
  },
  tel: {
    id: 'tel', nome: 'Theo', modelo: 'crianca-tel', cor: 0x6a8d73,
    voz: { semitons: 8, duracao: 1.2, expressividade: 0.6, reserva: { pitch: 1.6, rate: 0.85 } },
    traco: 'O menor. Imita os animais e percebe sons baixos. Falas curtinhas, com pausas.'
  },
  bibi: {
    id: 'bibi', nome: 'Bibi', modelo: 'abelha-bibi', cor: 0xc98a00,
    voz: { semitons: 9, duracao: 0.95, expressividade: 0.8, reserva: { pitch: 1.8, rate: 1.0 } },
    traco: 'Abelhinha dourada com sino em forma de flor. Conduz pelo olhar e pelo voo.'
  },
  narrador: {
    id: 'narrador', nome: '', modelo: '', cor: 0x7a4b1c,
    voz: { semitons: 4, duracao: 1.05, expressividade: 0.6, reserva: { pitch: 1.1, rate: 0.95 } },
    traco: 'Contagens e pistas neutras.'
  }
};
