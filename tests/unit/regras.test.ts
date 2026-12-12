import { describe, expect, it } from 'vitest';
import { Contador, Sequencia, destinoAutomatico, encaixa, sequenciaDeterministica } from '../../src/state/regras';
import { Ajuda } from '../../src/state/ajuda';
import { AJUDA, DIFICULDADE } from '../../src/content/dificuldade';

describe('correspondência de formas (ponte)', () => {
  it('só encaixa no contorno igual', () => {
    expect(encaixa('circulo', 'circulo')).toBe(true);
    expect(encaixa('circulo', 'quadrado')).toBe(false);
    expect(encaixa('triangulo', 'circulo')).toBe(false);
  });
  it('um toque basta quando há uma única vaga compatível e o nível permite', () => {
    expect(destinoAutomatico('circulo', ['quadrado', 'circulo'], true)).toBe(1);
    expect(destinoAutomatico('circulo', ['quadrado', 'circulo'], false)).toBeNull();
    expect(destinoAutomatico('circulo', ['circulo', 'circulo'], true)).toBeNull();
    expect(destinoAutomatico('triangulo', ['quadrado'], true)).toBeNull();
  });
});

describe('contagem única (lago)', () => {
  it('tocar o mesmo patinho de novo não conta em dobro', () => {
    const c = new Contador();
    expect(c.contar('p1')).toBe(1);
    expect(c.contar('p1')).toBeNull();
    expect(c.contar('p2')).toBe(2);
    expect(c.total).toBe(2);
  });
  it('retoma com os já encontrados salvos', () => {
    const c = new Contador(['p1', 'p3']);
    expect(c.contar('p3')).toBeNull();
    expect(c.contar('p2')).toBe(3);
  });
});

describe('sequência do eco', () => {
  it('erro não apaga o trecho certo', () => {
    const s = new Sequencia([0, 2, 1]);
    expect(s.tocar(0)).toBe('certo');
    expect(s.tocar(1)).toBe('erro');
    expect(s.pos).toBe(1);
    expect(s.esperado).toBe(2);
    expect(s.tocar(2)).toBe('certo');
    expect(s.tocar(1)).toBe('completo');
  });
  it('é determinística e não repete o mesmo som seguido', () => {
    const a = sequenciaDeterministica(6, 7), b = sequenciaDeterministica(6, 7);
    expect(a).toEqual(b);
    for (let i = 1; i < a.length; i++) expect(a[i]).not.toBe(a[i - 1]);
    expect(a.every((v) => v >= 0 && v < 3)).toBe(true);
  });
});

describe('ajuda progressiva', () => {
  it('olha aos 6 s, demonstra aos 12 s e volta ao silêncio com uma ação', () => {
    const a = new Ajuda(0);
    expect(a.tick(AJUDA.olharMs - 1)).toBeNull();
    expect(a.tick(AJUDA.olharMs)).toBe('olhar');
    expect(a.tick(AJUDA.demonstrarMs)).toBe('demonstrar');
    a.acaoRelevante(13000);
    expect(a.estado).toBe('quieto');
    expect(a.tick(13000 + AJUDA.olharMs)).toBe('olhar');
  });
  it('simplifica depois de duas tentativas frustradas, uma vez só', () => {
    const a = new Ajuda(0);
    expect(a.falha(1)).toBe(false);
    expect(a.falha(2)).toBe(true);
    expect(a.tolerancia).toBeGreaterThan(1);
    expect(a.falha(3)).toBe(false);
  });
  it('a pista falada toca uma vez por objetivo', () => {
    const a = new Ajuda(0);
    expect(a.podeFalar()).toBe(true);
    expect(a.podeFalar()).toBe(false);
    a.acerto(10);
    expect(a.podeFalar()).toBe(true);
  });
});

describe('três níveis de ajuda', () => {
  it('o nível 1 resolve a ponte com um toque e o nível 3 pede padrão', () => {
    expect(DIFICULDADE[1].ponte.toqueUnico).toBe(true);
    expect(DIFICULDADE[3].ponte.toqueUnico).toBe(false);
    expect(DIFICULDADE[3].ponte.padrao?.length).toBe(5);
    expect(DIFICULDADE[1].lago.filhotes).toBeLessThan(DIFICULDADE[3].lago.filhotes);
  });
});
