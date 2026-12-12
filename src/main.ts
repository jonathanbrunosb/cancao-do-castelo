import Phaser from 'phaser';
import { audio, diagnostico } from './audio/motor';
import { assinatura, compor } from './audio/composicao';
import type { Motivos } from './state/save';
import { narrador } from './audio/voz';
import { G } from './game/global';
import { areaAdultaAberta } from './game/ui';
import { Boot, Pausa } from './game/scenes/Boot';
import { Jardim } from './game/scenes/Jardim';
import { Mapa } from './game/scenes/Mapa';
import { Ponte } from './game/scenes/Ponte';
import { Lago } from './game/scenes/Lago';
import { Eco } from './game/scenes/Eco';
import { Festa } from './game/scenes/Festa';
import { Final } from './game/scenes/Final';

const retrato = () => window.innerHeight > window.innerWidth;
const tamanho = () => (retrato() ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 });

const jogo = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'jogo',
  backgroundColor: '#f3c98b',
  ...tamanho(),
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  audio: { noAudio: true }, // todo o áudio passa pelo motor próprio (src/audio)
  input: { activePointers: 3 },
  render: { antialias: true, roundPixels: false },
  scene: [Boot, Jardim, Mapa, Ponte, Lago, Eco, Festa, Final, Pausa]
});

// Em retrato a turma vai acima dos objetos: troca o tamanho lógico e reabre a cena (o progresso parcial está salvo).
let eraRetrato = retrato();
window.addEventListener('resize', () => {
  if (retrato() === eraRetrato) return;
  eraRetrato = retrato();
  const t = tamanho();
  jogo.scale.setGameSize(t.width, t.height);
  const ativa = jogo.scene.getScenes(true).find((s) => s.scene.key !== 'Pausa');
  if (ativa && ativa.scene.key !== 'Boot') { narrador.cancelar(); audio.pararLoop(); ativa.scene.restart(); }
});

// Pausa ao perder o foco, sem sobrepor áudio ao voltar.
// Qualquer gesto destrava o áudio (iOS só aceita alguns eventos; dentro de iframe também vale).
const destravar = () => { if (!audio.pronto && !document.hidden && !jogo.scene.isActive('Pausa')) { audio.desbloquear(); audio.setVolume(G.save.dados.prefs.volume); } };
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, destravar, { capture: true, passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { narrador.cancelar(); audio.suspender(); }
  else if (!jogo.scene.isActive('Pausa') && !areaAdultaAberta()) audio.retomar();
});

audio.setVolume(G.save.dados.prefs.volume);
// Ganchos de diagnóstico para os testes de navegador (sem rede, sem rastreamento).
Object.assign(window as object, { __jogo: jogo, __diag: diagnostico, __voz: narrador, __audio: audio, __assinatura: (m: Motivos) => assinatura(compor(m)) });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}
