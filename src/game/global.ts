import { Gravador } from '../state/save';

const q = new URLSearchParams(location.search);
const reduzidoSistema = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let store: Storage | null = null;
try { store = window.localStorage; } catch { store = null; }

/** Estado compartilhado do jogo (uma instância). */
export const G = {
  save: new Gravador(store, reduzidoSistema),
  /** Modo de teste: acelera tempos (não usado por jogadores). */
  rapido: q.has('rapido'),
  get movimentoReduzido() { return this.save.dados.prefs.movimentoReduzido || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); },
  retrato: false,
  W: 1920,
  H: 1080
};

export const fator = () => (G.rapido ? 6 : 1);
