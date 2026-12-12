/** Níveis de ajuda. Começa no mais simples; trocar o nível nunca apaga progresso. */
export type Nivel = 1 | 2 | 3;

export const NOME_NIVEL: Record<Nivel, string> = {
  1: '2–3 anos • junto',
  2: '4 anos • explorador',
  3: '5–6 anos • inventor'
};

export type Cor = 'vermelha' | 'amarela' | 'azul';
export type Forma = 'circulo' | 'quadrado' | 'triangulo';

export interface ConfigFases {
  jardim: { flores: Cor[]; pedidos: Cor[]; sequencia: Cor[] | null };
  ponte: { pecas: Forma[]; padrao: Forma[] | null; toqueUnico: boolean };
  lago: { filhotes: number; escondidos: boolean; lirios: boolean };
  bosque: { rodadas: number[] };
  festa: { podeDesligar: boolean; velocidades: boolean };
}

export const DIFICULDADE: Record<Nivel, ConfigFases> = {
  1: {
    jardim: { flores: ['vermelha', 'amarela'], pedidos: ['amarela'], sequencia: null },
    ponte: { pecas: ['circulo'], padrao: null, toqueUnico: true },
    lago: { filhotes: 2, escondidos: false, lirios: false },
    bosque: { rodadas: [1, 1, 1] },
    festa: { podeDesligar: false, velocidades: false }
  },
  2: {
    jardim: { flores: ['vermelha', 'amarela', 'azul'], pedidos: ['amarela', 'azul'], sequencia: null },
    ponte: { pecas: ['circulo', 'quadrado', 'triangulo'], padrao: null, toqueUnico: false },
    lago: { filhotes: 3, escondidos: true, lirios: false },
    bosque: { rodadas: [2, 2] },
    festa: { podeDesligar: true, velocidades: false }
  },
  3: {
    jardim: { flores: ['vermelha', 'amarela', 'azul'], pedidos: ['amarela'], sequencia: ['vermelha', 'azul', 'amarela'] },
    ponte: { pecas: ['circulo', 'quadrado', 'triangulo'], padrao: ['circulo', 'triangulo', 'circulo', 'triangulo', 'circulo'], toqueUnico: false },
    lago: { filhotes: 5, escondidos: true, lirios: true },
    bosque: { rodadas: [3, 4] },
    festa: { podeDesligar: true, velocidades: true }
  }
};

/** Tempos da ajuda (ms) – hipóteses de design a validar com famílias. */
export const AJUDA = { olharMs: 6000, demonstrarMs: 12000, tentativasParaSimplificar: 2 };
