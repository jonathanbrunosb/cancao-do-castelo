import type { PersonagemId } from '../elenco';

/** Gestos que os atores sabem executar (src/game/actors). */
export type Gesto =
  | 'nenhum' | 'olhar-torre' | 'palmas' | 'mao-orelha' | 'sair-flor' | 'apontar'
  | 'festejar' | 'imitar-sino' | 'sussurrar' | 'olhar-jogador' | 'acenar' | 'imitar-pato' | 'voar';

export interface Fala {
  id: string;
  quem: PersonagemId;
  texto: string;
  /** Arquivo de áudio local em public/assets/voz. */
  audio: string;
  gesto: Gesto;
}

const amostras: Record<string, string> = {
  'intro-1': 'gigi', 'intro-2': 'joaquim', 'lago-fim': 'theo'
};
const emAudicao = typeof location !== 'undefined' && new URLSearchParams(location.search).has('audicao');

const f = (id: string, quem: PersonagemId, texto: string, gesto: Gesto = 'nenhum'): Fala =>
  ({ id, quem, texto, audio: emAudicao && amostras[id] ? `assets/audicao/${amostras[id]}.mp3` : `assets/voz/${id}.mp3`, gesto });

/** Roteiro completo. A ordem aqui é a do roteiro de gravação (docs/ROTEIRO.md). */
export const FALAS: Fala[] = [
  // Abertura
  f('intro-1', 'gigi', 'Ué… o sino balançou. Cadê o som?', 'olhar-torre'),
  f('intro-2', 'joaquim', 'Será que ele esqueceu a música?', 'palmas'),
  f('intro-3', 'tel', 'Bzzz…', 'mao-orelha'),
  f('intro-4', 'bibi', 'O vento espalhou a canção pelo vale! Vamos fazer uma nova?', 'sair-flor'),
  f('intro-5', 'gigi', 'Acorde a flor amarela!', 'apontar'),
  // Jardim
  f('jardim-pede-vermelha', 'gigi', 'Agora a flor vermelha, redondinha!', 'apontar'),
  f('jardim-pede-azul', 'gigi', 'E a azul, com pétalas de gota!', 'apontar'),
  f('jardim-nome-vermelha', 'gigi', 'Essa é a vermelha. Olha a estrela da Bibi!', 'apontar'),
  f('jardim-nome-amarela', 'gigi', 'Essa é a amarela, brilhante como estrela!', 'apontar'),
  f('jardim-nome-azul', 'gigi', 'Essa é a azul. Olha a estrela da Bibi!', 'apontar'),
  f('jardim-tel-trim', 'tel', 'Trim… trim!', 'imitar-sino'),
  f('jardim-sequencia', 'bibi', 'Escuta as flores… agora você!', 'voar'),
  f('jardim-fim', 'gigi', 'O pólen mostrou o caminho! Vamos para a ponte!', 'festejar'),
  // Mapa
  f('mapa-chegada', 'bibi', 'Olha o vale inteirinho! Vem comigo!', 'voar'),
  f('mapa-castelo', 'gigi', 'O castelo está esperando a nossa música!', 'apontar'),
  // Ponte
  f('ponte-1', 'joaquim', 'Olha o buraco na ponte! Vamos encaixar a roda?', 'apontar'),
  f('ponte-padrao', 'joaquim', 'Bola, triângulo, bola… o que vem depois?', 'palmas'),
  f('ponte-outra', 'joaquim', 'Hum… essa não cabe. Olha o desenho!', 'nenhum'),
  f('ponte-fim', 'joaquim', 'A ponte está pronta! Toc, toc, toc!', 'palmas'),
  f('ponte-qua', 'tel', 'Quá?', 'mao-orelha'),
  // Lago
  f('lago-1', 'tel', 'Quá! Tem patinho atrás da folha!', 'imitar-pato'),
  f('lago-visivel', 'tel', 'Quá! Olha os patinhos!', 'imitar-pato'),
  f('lago-lirios', 'gigi', 'Um lírio para cada patinho!', 'apontar'),
  f('conta-1', 'narrador', 'Um!', 'nenhum'),
  f('conta-2', 'narrador', 'Dois!', 'nenhum'),
  f('conta-3', 'narrador', 'Três!', 'nenhum'),
  f('conta-4', 'narrador', 'Quatro!', 'nenhum'),
  f('conta-5', 'narrador', 'Cinco!', 'nenhum'),
  f('lago-fim', 'tel', 'Família… toda junta!', 'festejar'),
  // Bosque
  f('bosque-1', 'joaquim', 'Escuta… agora é a sua vez!', 'mao-orelha'),
  f('bosque-de-novo', 'bibi', 'Escuta de novo, bem devagar.', 'voar'),
  f('bosque-livre', 'gigi', 'Agora inventa a sua música!', 'festejar'),
  f('bosque-fim', 'joaquim', 'Os cogumelos acenderam o portão!', 'festejar'),
  // Festa
  f('festa-1', 'bibi', 'Ainda falta alguém…', 'imitar-sino'),
  f('festa-2', 'gigi', 'Falta você!', 'olhar-jogador'),
  f('festa-sino', 'joaquim', 'O sino grande desceu! Toca nele!', 'apontar'),
  f('refrao-1', 'gigi', 'Trim, toc, quá, vem cá brincar!', 'festejar'),
  f('refrao-2', 'joaquim', 'Com a nossa turma, o castelo vai cantar!', 'festejar'),
  f('festa-fim', 'tel', 'Ela aprendeu!', 'sussurrar'),
  // Final
  f('final-1', 'gigi', 'Quer tocar de novo? O palco é seu!', 'acenar'),
  // Pistas genéricas
  f('pista-toque', 'bibi', 'Toca aqui!', 'voar'),
  f('pista-escuta', 'bibi', 'Escuta só…', 'voar')
];

export const FALA: Record<string, Fala> = Object.fromEntries(FALAS.map((x) => [x.id, x]));

export function fala(id: string): Fala {
  const x = FALA[id];
  if (!x) throw new Error(`Fala inexistente: ${id}`);
  return x;
}
