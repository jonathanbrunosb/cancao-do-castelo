import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import * as P from '../art/pintura';
import { G } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

/** Final tranquilo: o palco (tocar de novo) e o livro (fecha e volta ao mapa). Sem reinício automático. */
export class Final extends CenaBase {
  constructor() { super('Final'); }
  private palco!: Phaser.GameObjects.Container;
  create() {
    this.base();
    const { W, H, retrato } = this;
    this.fundoJardim();
    this.add.rectangle(0, 0, W, H, 0xff9a5a, 0.18).setOrigin(0);
    this.criarTurma(undefined, retrato ? [{ x: W * 0.2, y: H * 0.5 }, { x: W * 0.5, y: H * 0.51 }, { x: W * 0.8, y: H * 0.52 }] : undefined);
    this.palco = this.add.container(W * (retrato ? 0.3 : 0.58), H * (retrato ? 0.8 : 0.82)).setDepth(3000);
    this.palco.add([this.add.image(0, 30, 'palco').setScale(0.32), this.add.image(0, -60, P.sinoTulipa(this, 'sino-rosto', '#ffcf4a', true)).setScale(0.55)]);
    const livro = this.add.image(W * (retrato ? 0.72 : 0.82), H * (retrato ? 0.8 : 0.8), 'livro').setDepth(3000).setScale(retrato ? 1.3 : 1.1);
    this.tweens.add({ targets: [this.palco, livro], y: '-=10', duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.alvos.add('palco', this.palco, () => { this.agiu(); audio.resposta('sino', 74, 0.7); this.ir('Festa', { livre: true }); }, 150);
    this.alvos.add('livro', livro, () => {
      this.agiu(); audio.efeito('folha');
      this.alvos.bloqueado = true;
      this.tweens.add({ targets: livro, scaleX: 0.05, duration: 500, ease: 'Sine.in', onComplete: () => { G.save.dados.fase = 'mapa'; G.save.salvar(); this.alvos.bloqueado = false; this.ir('Mapa'); } });
    }, 120);
    this.hud();
    // Créditos discretos para os adultos; não bloqueiam o brincar.
    const cred = this.add.text(W / 2, H * (retrato ? 0.2 : 0.12), 'Gigi, Joaquim e Theo\nA Canção do Castelo', { fontFamily: 'system-ui, sans-serif', fontSize: retrato ? '54px' : '46px', color: '#7a3a1a', align: 'center', fontStyle: 'bold' }).setOrigin(0.5).setAlpha(0).setDepth(7000);
    this.tweens.add({ targets: cred, alpha: 0.9, duration: 1500, hold: 5000, yoyo: true });
    this.falaPista = 'final-1';
    this.time.delayedCall(600, () => void this.dizer('final-1', this.palco));
    this.time.addEvent({ delay: 4000, loop: true, callback: () => this.turma[Math.floor(Math.random() * 3)]?.gesto('acenar', this.palco) });
  }
  alvoCerto(): string | null { return this.alvos.bloqueado ? null : 'livro'; }
  alvoAjuda(): PontoAjuda | null { return { x: this.palco.x, y: this.palco.y - 60 }; }
}
