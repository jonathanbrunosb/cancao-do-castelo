import { describe, expect, it } from 'vitest';
import { BPM, CAMADAS, PENTA, assinatura, compor, proximoPulso } from '../../src/audio/composicao';
import { CHAVE_SAVE, Gravador, restaurar, saveNovo, validarObjetivos, type Armazenamento, type Motivos } from '../../src/state/save';

const A: Motivos = { flores: ['vermelha', 'azul'], encaixes: ['circulo', 'triangulo'], patinhos: 3, eco: [0, 2, 1] };
const B: Motivos = { flores: ['amarela'], encaixes: ['quadrado'], patinhos: 5, eco: [2, 2, 0] };
const naEscala = (midi: number) => PENTA.map((n) => n % 12).includes(midi % 12);

describe('música determinística', () => {
  it('mesmas escolhas geram a mesma música', () => {
    expect(assinatura(compor(A))).toBe(assinatura(compor(structuredClone(A))));
  });
  it('escolhas diferentes geram músicas diferentes', () => {
    expect(assinatura(compor(A))).not.toBe(assinatura(compor(B)));
  });
  it('todas as notas ficam em ré maior pentatônica, em dois compassos, a 88 BPM', () => {
    const notas = compor(A, [...CAMADAS, 'base']);
    expect(BPM).toBe(88);
    expect(notas.every((n) => n.passo >= 0 && n.passo < 16)).toBe(true);
    expect(notas.every((n) => naEscala(n.midi))).toBe(true);
  });
  it('sem motivos coletados ainda toca algo (nenhuma combinação falha)', () => {
    const vazia = compor({ flores: [], encaixes: [], patinhos: 0, eco: [] });
    for (const c of CAMADAS) expect(vazia.some((n) => n.inst === c)).toBe(true);
  });
  it('camada nova entra no próximo pulso', () => {
    const p = 60 / BPM;
    expect(proximoPulso(0.1, 0, BPM)).toBeCloseTo(p);
    expect(proximoPulso(p, 0, BPM)).toBeCloseTo(p);
  });
});

class Memoria implements Armazenamento {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

describe('salvar e restaurar', () => {
  it('lixo, JSON quebrado e versão futura voltam a um jogo novo sem erro', () => {
    for (const x of ['{quebrado', 'null', '42', '[]', JSON.stringify({ v: 99, concluidas: ['jardim'] }), undefined, null]) {
      expect(() => restaurar(x)).not.toThrow();
      expect(restaurar(x).concluidas).toEqual([]);
    }
  });
  it('campos inválidos são filtrados e o resto é mantido', () => {
    const s = restaurar({ v: 1, concluidas: ['jardim', 'hackeado', 'ponte'], ajuda: 7, motivos: { flores: ['azul', 'roxa'], patinhos: 99, eco: [0, 5, 1] }, prefs: { volume: 3, legendas: 'sim' } });
    expect(s.concluidas).toEqual(['jardim', 'ponte']);
    expect(s.ajuda).toBe(1);
    expect(s.motivos.flores).toEqual(['azul']);
    expect(s.motivos.patinhos).toBe(5);
    expect(s.motivos.eco).toEqual([0, 1]);
    expect(s.prefs.volume).toBe(1);
    expect(s.prefs.legendas).toBe(true);
    expect(s.instrumentos).toEqual(['jardim', 'ponte']);
    expect(s.fase).toBe('mapa');
  });
  it('grava e recupera o progresso parcial; concluir troca o motivo e libera a próxima', () => {
    const st = new Memoria();
    const g = new Gravador(st);
    g.dados.objetivos.lago = { achados: ['p1'] };
    g.salvar();
    const g2 = new Gravador(st);
    expect(g2.dados.objetivos.lago).toEqual({ achados: ['p1'], lirios: [] });
    expect(g2.liberada('ponte')).toBe(false);
    g2.concluir('jardim', { flores: ['vermelha'] });
    const g3 = new Gravador(st);
    expect(g3.dados.motivos.flores).toEqual(['vermelha']);
    expect(g3.liberada('ponte')).toBe(true);
    expect(g3.proxima()).toBe('ponte');
    expect(JSON.parse(st.getItem(CHAVE_SAVE)!).v).toBe(1);
  });
  it('progresso parcial com tipos errados é limpo e não trava a fase (CC-003)', () => {
    const o = validarObjetivos({ ponte: { cheias: 'xx', ordem: ['circulo', 9] }, jardim: { notas: 'x', abertas: ['azul'], pedido: -3 }, lago: { achados: [1, 'filhote-0', 'filhote-0'] }, bosque: 'oi', festa: { ouvidos: ['sino', 'gaita'] }, estranho: {} });
    expect(o.ponte).toEqual({ ordem: ['circulo'], cheias: [] });
    expect(o.jardim).toEqual({ abertas: ['azul'], notas: [], pedido: 0, seq: 0, fezPrimeira: false });
    expect(o.lago).toEqual({ achados: ['filhote-0'], lirios: [] });
    expect(o.bosque).toBeUndefined();
    expect(o.festa).toEqual({ ouvidos: ['sino'] });
    expect(o.estranho).toBeUndefined();
    expect(restaurar({ v: 1, objetivos: { ponte: { cheias: 'xx' } } }).objetivos.ponte).toEqual({ ordem: [], cheias: [] });
  });
  it('armazenamento bloqueado não impede de jogar', () => {
    const quebrado: Armazenamento = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('cheio'); }, removeItem: () => undefined };
    const g = new Gravador(quebrado);
    expect(() => g.salvar()).not.toThrow();
    expect(g.dados).toEqual({ ...saveNovo(), atualizadoEm: g.dados.atualizadoEm });
  });
});
