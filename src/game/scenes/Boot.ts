import Phaser from 'phaser';
import * as P from '../art/pintura';
import { carregarArte } from '../actors/atores';
import { G } from '../global';
import { audio } from '../../audio/motor';
import { abrirAreaAdulta, areaAdultaAberta, fecharAreaAdulta } from '../ui';

/** Gera as texturas comuns e decide para onde ir (retomada do save). */
export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() { carregarArte(this); }
  create() {
    P.iconesInterface(this); P.brilho(this); P.polen(this); P.sombraContato(this); P.bibi(this); P.borboleta(this);
    document.getElementById('carregando')?.remove();
    const s = G.save.dados;
    if (!s.concluidas.includes('jardim')) this.scene.start('Jardim');
    else if (s.fase === 'final') this.scene.start('Final');
    else this.scene.start('Mapa');
  }
}

/** Pausa: retomar, ir ao mapa e área adulta (segurar o cadeado). */
export class Pausa extends Phaser.Scene {
  constructor() { super('Pausa'); }
  create(d: { de: string }) {
    const W = this.scale.width, H = this.scale.height, ret = H > W;
    this.add.rectangle(0, 0, W, H, 0x3a2410, 0.55).setOrigin(0).setInteractive();
    const esp = ret ? 300 : 340;
    const mk = (k: string, i: number) => this.add.image(W / 2 + (i - 1) * esp, H / 2, k).setScale(ret ? 1.9 : 1.6).setInteractive({ useHandCursor: true });
    const retomar = mk('ui-play', 0), mapa = mk('ui-mapa', 1), adulto = mk('ui-cadeado', 2).setScale(ret ? 1.3 : 1.1);
    let fechada = false;
    const fechar = (destino?: string) => {
      if (fechada) return; fechada = true;
      fecharAreaAdulta();
      audio.retomar();
      this.scene.stop();
      if (destino) { const c = this.scene.get(d.de); this.scene.resume(d.de); (c as unknown as { ir: (k: string) => void }).ir(destino); }
      else this.scene.resume(d.de);
      (this.scene.get(d.de) as unknown as { expor?: () => void }).expor?.(); // ganchos de teste voltam para a cena
    };
    retomar.on('pointerup', () => fechar());
    mapa.on('pointerup', () => fechar(G.save.dados.concluidas.includes('jardim') ? 'Mapa' : 'Jardim'));
    // Área adulta: segurar 1,5 s (crianças pequenas raramente fazem isso por acaso)
    const anel = this.add.graphics();
    let t0 = 0; let segurando = false;
    adulto.on('pointerdown', () => { t0 = this.time.now; segurando = true; });
    const soltar = () => { segurando = false; anel.clear(); };
    adulto.on('pointerup', soltar); adulto.on('pointerout', soltar);
    const aoQuadro = () => {
      if (!segurando) return;
      const p = Math.min(1, (this.time.now - t0) / (G.rapido ? 200 : 1500));
      anel.clear().lineStyle(14, 0xffd84a).beginPath().arc(adulto.x, adulto.y, 110, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2).strokePath();
      if (p >= 1) {
        soltar();
        abrirAreaAdulta(() => fechar(), () => { fechar('Festa'); });
      }
    };
    this.events.on('update', aoQuadro);
    this.events.once('shutdown', () => this.events.off('update', aoQuadro));
    const kb = this.input.keyboard;
    kb?.on('keydown-ESC', () => fechar());
    kb?.on('keydown-ENTER', () => { if (!areaAdultaAberta()) fechar(); });
    (window as unknown as { __cc: unknown }).__cc = { cena: 'Pausa', alvos: () => {
      const r = this.game.canvas.getBoundingClientRect(), s = r.width / W;
      return [['retomar', retomar], ['mapa', mapa], ['adulto', adulto]].map(([id, o]) => ({ id, x: r.left + (o as Phaser.GameObjects.Image).x * s, y: r.top + (o as Phaser.GameObjects.Image).y * s, d: (o as Phaser.GameObjects.Image).displayWidth * s }));
    }, save: G.save.dados, ocupado: () => false };
  }
}
