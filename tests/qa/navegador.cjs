/* QA independente (Ultron) — casos que a suíte tests/e2e não cobre.
   Requer build pronto (npm run build). Sobe o vite preview, roda cada caso num contexto descartável
   e grava evidências em <dir>. Uso:
     NODE_PATH=$(npm root -g) node tests/qa/navegador.cjs artifacts/qa/<AAAA-MM-DD-HHMM> [filtro]
   Observação: os ganchos window.__cc / __jogo são usados só para LER estado (posição dos alvos,
   foco do teclado, zoom da câmera). Toda ação de jogo é feita com mouse, toque ou teclado reais. */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '../..');
const SAIDA = path.resolve(process.argv[2] || path.join(RAIZ, 'artifacts/qa/local'));
const FILTRO = process.argv[3] || '';
const PORTA = Number(process.env.PORTA || 4173);
const ORIGEM = `http://localhost:${PORTA}`;
const CHAVE = 'cancaoCastelo.v1';
fs.mkdirSync(SAIDA, { recursive: true });

const resultados = [];
const ok = (caso, nome, cond, info = '') => {
  resultados.push({ caso, nome, ok: !!cond, info });
  console.log(`${cond ? '✔' : '✘'} [${caso}] ${nome}${info ? ' — ' + String(info).slice(0, 400) : ''}`);
};

async function servidor() {
  // Porta ocupada (ex.: vite órfão da suíte e2e) invalidaria o teste offline: recusa em vez de reaproveitar.
  const ocupada = await fetch(`${ORIGEM}/`).then(() => true, () => false);
  if (ocupada) throw new Error(`porta ${PORTA} já está em uso por outro processo`);
  const p = spawn(path.join(RAIZ, 'node_modules/.bin/vite'), ['preview', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'pipe' });
  for (let i = 0; i < 80; i++) { try { await fetch(`${ORIGEM}/`); return p; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  throw new Error('preview não subiu');
}

const cc = (page) => page.evaluate(() => {
  const c = window.__cc; if (!c) return null;
  return { cena: c.cena, alvos: c.alvos(), proximo: c.proximo ? c.proximo() : null, save: JSON.parse(JSON.stringify(c.save)) };
}).catch(() => null);

/** Contexto descartável com coleta de erros, requisições e AudioContexts. */
async function novo(b, { vp = { width: 1024, height: 768 }, save, toque = false, reducedMotion, semSpeech = true, sw = 'block' } = {}) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: toque, serviceWorkers: sw, reducedMotion });
  const page = await ctx.newPage();
  const erros = []; const reqs = [];
  page.on('pageerror', (x) => erros.push(x.message));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  ctx.on('request', (r) => reqs.push(r.url()));
  await page.addInitScript(({ save, chave, semSpeech }) => {
    if (save !== undefined && !sessionStorage.getItem('__qaSemeado')) { localStorage.setItem(chave, typeof save === 'string' ? save : JSON.stringify(save)); sessionStorage.setItem('__qaSemeado', '1'); }
    if (semSpeech) { try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {} }
    else if (window.speechSynthesis) { const o = window.speechSynthesis.speak.bind(window.speechSynthesis); window.__speak = 0; window.speechSynthesis.speak = (u) => { window.__speak++; return o(u); }; }
    // Guarda os AudioContexts criados pelo jogo para observar suspensão/retomada.
    const A = window.AudioContext; window.__ctxs = [];
    if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctxs.push(this); } };
  }, { save, chave: CHAVE, semSpeech });
  return { ctx, page, erros, reqs };
}

/** Estado real das cenas: window.__cc continua apontando para a Pausa depois de retomar. */
const ativa = (page) => page.evaluate(() => {
  const g = window.__jogo; const ks = g.scene.getScenes(true).map((x) => x.scene.key);
  const k = ks.find((x) => x !== 'Pausa'); const sc = k && g.scene.getScene(k);
  return { pausa: g.scene.isActive('Pausa'), cena: k ?? null, alvos: sc?.alvos?.emCss?.() ?? [] };
});

async function clicar(page, a, toque) { if (toque) await page.touchscreen.tap(a.x, a.y); else await page.mouse.click(a.x, a.y); }

/** Joga seguindo o objeto que faz a história avançar, até a condição `parar`. */
async function jogarAte(page, parar, { toque = false, limite = 240000, capturas, prefixo = '' } = {}) {
  const t0 = Date.now(); const vistas = new Set(); let toques = 0;
  while (Date.now() - t0 < limite) {
    const s = await cc(page);
    if (!s) { await page.waitForTimeout(150); continue; }
    if (capturas && !vistas.has(s.cena) && s.cena !== 'Pausa') { vistas.add(s.cena); await page.waitForTimeout(500); await page.screenshot({ path: path.join(capturas, `${prefixo}${s.cena}.png`) }); }
    if (parar(s)) return { s, toques, ms: Date.now() - t0 };
    const alvo = s.proximo && s.alvos.find((a) => a.id === s.proximo);
    if (!alvo) { await page.waitForTimeout(120); continue; }
    await clicar(page, alvo, toque); toques++;
    await page.waitForTimeout(90);
  }
  return { s: await cc(page), toques, ms: Date.now() - t0, esgotou: true };
}

const casos = {};

// ---------------------------------------------------------------- 1. Rede real numa partida completa
casos.rede = async (b) => {
  const { ctx, page, erros, reqs } = await novo(b, { save: { v: 1, ajuda: 1, prefs: { volume: 0.8, legendas: true, movimentoReduzido: false } }, semSpeech: false });
  const legendas = new Set();
  await page.exposeFunction('__qaLegenda', (t) => legendas.add(t));
  await page.addInitScript(() => {
    new MutationObserver(() => { const l = document.getElementById('legenda'); if (l && l.classList.contains('on')) window.__qaLegenda(l.textContent); })
      .observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  });
  await page.goto(`${ORIGEM}/?rapido`); // com voz real (arquivos), volume 0.8
  const dir = path.join(SAIDA, 'rede'); fs.mkdirSync(dir, { recursive: true });
  const r = await jogarAte(page, (s) => s.cena === 'Final' && s.save.concluidas.includes('festa'), { capturas: dir, limite: 300000 });
  const diag = await page.evaluate(() => ({ ...window.__diag, falas: window.__diag.falas.length, speak: window.__speak ?? null, ctx: window.__ctxs.map((c) => c.state) }));
  const externas = reqs.filter((u) => !u.startsWith(ORIGEM) && !u.startsWith('data:') && !u.startsWith('blob:'));
  const tipos = {}; reqs.forEach((u) => { const e = (u.split('?')[0].match(/\.(\w+)$/) || [, 'outro'])[1]; tipos[e] = (tipos[e] || 0) + 1; });
  fs.writeFileSync(path.join(dir, 'requisicoes.json'), JSON.stringify({ total: reqs.length, tipos, externas, todas: [...new Set(reqs)] }, null, 1));
  fs.writeFileSync(path.join(dir, 'legendas.json'), JSON.stringify([...legendas], null, 1));
  ok('rede', 'partida completa (nível 1, voz real, 1024×768)', !r.esgotou && r.s?.cena === 'Final', `${r.toques} toques, ${(r.ms / 1000).toFixed(0)} s`);
  ok('rede', 'nenhuma requisição fora da própria origem', externas.length === 0, `${reqs.length} requisições; externas: ${externas.slice(0, 5).join(', ') || 'nenhuma'}`);
  ok('rede', 'MP3 locais realmente carregados', (tipos.mp3 || 0) >= 10, `mp3=${tipos.mp3 || 0}`);
  ok('rede', 'voz real sem sobreposição (maxVozesSimultaneas ≤ 1)', diag.maxVozesSimultaneas <= 1, `máx ${diag.maxVozesSimultaneas}, ${diag.falas} falas, loops máx ${diag.maxLoops}`);
  ok('rede', 'com MP3 presente não usa a voz do aparelho', !diag.speak, `speechSynthesis.speak chamado ${diag.speak} vez(es)`);
  ok('rede', 'legendas apareceram durante as falas', legendas.size >= 5, `${legendas.size} legendas distintas`);
  ok('rede', 'sem erros no console', erros.length === 0, erros.slice(0, 3).join(' | '));
  await ctx.close();
};

// ---------------------------------------------------------------- 2. MP3 indisponível (404) e sem speechSynthesis
casos.semvoz404 = async (b) => {
  const { ctx, page, erros } = await novo(b, { save: { v: 1, ajuda: 2, prefs: { volume: 0.8, legendas: true, movimentoReduzido: false } } });
  await page.route('**/*.mp3', (r) => r.fulfill({ status: 404, body: '' }));
  await page.goto(`${ORIGEM}/?rapido`);
  let viuLegenda = false;
  const r = await jogarAte(page, (s) => s.save.concluidas.includes('jardim') && s.cena === 'Mapa', { limite: 90000 });
  viuLegenda = await page.evaluate(() => window.__diag.falas.length > 0);
  ok('semvoz404', 'MP3 com 404 e sem voz do aparelho: jardim nível 2 concluído com legenda', !r.esgotou && viuLegenda, `${r.toques} toques; falas ${await page.evaluate(() => window.__diag.falas.length)}`);
  ok('semvoz404', 'sem erros de página', erros.filter((e) => !/404|Failed to load resource/.test(e)).length === 0, erros.filter((e) => !/404|Failed to load/.test(e)).slice(0, 3).join(' | '));
  await page.screenshot({ path: path.join(SAIDA, 'semvoz404-mapa.png') });
  await ctx.close();
};

// ---------------------------------------------------------------- 3. Saves corrompidos
const base = (x) => ({ v: 1, introVista: true, prefs: { volume: 0, legendas: true, movimentoReduzido: true }, ...x });
const quatro = ['jardim', 'ponte', 'lago', 'bosque'];
const SAVES = [
  { nome: 'json-quebrado', save: '{"v":1,"fase":"ponte",', espera: 'Jardim' },
  { nome: 'versao-futura', save: { v: 99, fase: 'final', concluidas: quatro }, espera: 'Jardim' },
  { nome: 'numero', save: '42', espera: 'Jardim' },
  { nome: 'null', save: 'null', espera: 'Jardim' },
  { nome: 'lista', save: '[1,2,3]', espera: 'Jardim' },
  { nome: 'texto', save: '"oi"', espera: 'Jardim' },
  { nome: 'campos-fora-do-dominio', save: { v: 1, fase: 'xyz', concluidas: ['jardim', 'dragao', 3, null], instrumentos: 'tudo', ajuda: 7, motivos: { flores: ['roxa', 'azul'], encaixes: 'x', patinhos: 1e9, eco: [9, -1, 1] }, prefs: { volume: 'alto', legendas: 'sim', movimentoReduzido: 1 }, atualizadoEm: 'ontem' }, espera: 'Mapa' },
  { nome: 'objetivos-nao-objeto', save: base({ objetivos: 'quebrado', concluidas: ['jardim'] }), espera: 'Mapa' },
  // Objetivos parciais fora do domínio: o jogo abre, mas a fase precisa abrir também.
  { nome: 'obj-jardim-notas', save: base({ objetivos: { jardim: { abertas: [], notas: 'x', pedido: 0, seq: 0, fezPrimeira: true } } }), espera: 'Jardim', tocarFlor: true },
  { nome: 'obj-ponte', save: base({ concluidas: ['jardim'], objetivos: { ponte: { ordem: 5, cheias: 'xx' } } }), espera: 'Mapa', entrar: 'ponte' },
  { nome: 'obj-lago', save: base({ concluidas: ['jardim', 'ponte'], objetivos: { lago: { achados: 'abc', lirios: 7 } } }), espera: 'Mapa', entrar: 'lago' },
  { nome: 'obj-bosque', save: base({ concluidas: ['jardim', 'ponte', 'lago'], objetivos: { bosque: { rodada: 'x', aprendido: 'y' } } }), espera: 'Mapa', entrar: 'bosque' },
  { nome: 'obj-festa', save: base({ concluidas: quatro, objetivos: { festa: { ouvidos: 'abc' } } }), espera: 'Mapa', entrar: 'festa' }
];
casos.save = async (b) => {
  const dir = path.join(SAIDA, 'save'); fs.mkdirSync(dir, { recursive: true });
  for (const c of SAVES) {
    const { ctx, page, erros } = await novo(b, { save: c.save });
    await page.goto(`${ORIGEM}/?rapido&semvoz`);
    await page.waitForFunction(() => !!window.__cc, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(800);
    let s = await cc(page);
    const abriu = s?.cena === c.espera;
    let info = `cena=${s?.cena}`;
    if (c.entrar && abriu) {
      // Espera o mapa liberar os toques e toca no local da fase.
      await page.waitForFunction((id) => window.__cc?.alvos().some((a) => a.id === id), `local-${c.entrar}`, { timeout: 10000 }).catch(() => {});
      s = await cc(page); const l = s?.alvos.find((a) => a.id === `local-${c.entrar}`);
      if (l) await clicar(page, l, false);
      await page.waitForTimeout(3500);
      s = await cc(page); info += ` → ${s?.cena}, alvos: ${s?.alvos.map((a) => a.id).join(',')}`;
    }
    if (c.tocarFlor && abriu) {
      await page.waitForTimeout(800);
      s = await cc(page); const f = s?.alvos.find((a) => a.id.startsWith('flor-'));
      if (f) { await clicar(page, f, false); await page.waitForTimeout(600); }
      s = await cc(page); info += ` → após tocar ${f?.id}: notas=${JSON.stringify(s?.save.objetivos?.jardim?.notas)}`;
    }
    await page.screenshot({ path: path.join(dir, `${c.nome}.png`) });
    const salvo = await page.evaluate((k) => localStorage.getItem(k), CHAVE);
    ok('save', `${c.nome}: abre sem erro`, abriu && erros.length === 0, `${info}${erros.length ? ' | ERRO: ' + erros.slice(0, 2).join(' | ') : ''}`);
    fs.writeFileSync(path.join(dir, `${c.nome}.json`), JSON.stringify({ entrada: c.save, erros, gravadoDepois: salvo }, null, 1));
    await ctx.close();
  }
  // Armazenamento bloqueado (getItem/setItem lançam).
  const { ctx, page, erros } = await novo(b, {});
  await page.addInitScript(() => { Storage.prototype.getItem = () => { throw new Error('bloqueado'); }; Storage.prototype.setItem = () => { throw new Error('cheio'); }; });
  await page.goto(`${ORIGEM}/?rapido&semvoz`); await page.waitForTimeout(1500);
  const s = await cc(page);
  ok('save', 'localStorage bloqueado: abre sem erro', s?.cena === 'Jardim' && erros.length === 0, `cena=${s?.cena} ${erros.slice(0, 2).join(' | ')}`);
  await ctx.close();
};

// ---------------------------------------------------------------- 4. Teclado (Tab + Enter)
async function focoAtual(page) {
  return page.evaluate(() => {
    const c = window.__cc; const sc = window.__jogo.scene.getScene(c.cena);
    const al = sc?.alvos; if (!al) return null;
    const at = al.ativos(); const a = at[al.foco];
    return { id: a ? a.id : null, anelVisivel: al.anel.visible, n: at.length };
  });
}
async function teclado(page, parar, limite = 120000) {
  const t0 = Date.now(); let teclas = 0; const log = [];
  while (Date.now() - t0 < limite) {
    const s = await cc(page);
    if (!s) { await page.waitForTimeout(150); continue; }
    if (parar(s)) return { ok: true, teclas, log };
    if (!s.proximo) { await page.waitForTimeout(120); continue; }
    let f = await focoAtual(page); let giros = 0;
    while (f && f.id !== s.proximo && giros < 12) { await page.keyboard.press('Tab'); teclas++; giros++; f = await focoAtual(page); }
    if (f?.id === s.proximo) { await page.keyboard.press('Enter'); teclas++; log.push(`${s.cena}:${s.proximo}${f.anelVisivel ? '' : '(sem anel!)'}`); }
    await page.waitForTimeout(150);
  }
  return { ok: false, teclas, log };
}
casos.teclado = async (b) => {
  for (const nivel of [1, 2, 3]) {
    const { ctx, page, erros } = await novo(b, { save: { v: 1, ajuda: nivel, prefs: { volume: 0, legendas: true, movimentoReduzido: false } } });
    await page.goto(`${ORIGEM}/?rapido&semvoz`); await page.waitForFunction(() => !!window.__cc);
    const r = await teclado(page, (s) => s.save.concluidas.includes('jardim'));
    const semAnel = r.log.filter((x) => x.includes('sem anel')).length;
    ok('teclado', `jardim nível ${nivel} só com Tab/Enter`, r.ok && erros.length === 0, `${r.teclas} teclas; ${r.log.join(' ')} ${erros.slice(0, 2).join(' | ')}`);
    ok('teclado', `nível ${nivel}: anel de foco visível em todo Enter`, semAnel === 0, `${semAnel} Enter sem anel visível`);
    if (nivel === 1) {
      await page.screenshot({ path: path.join(SAIDA, 'teclado-jardim-fim.png') });
      // Bônus: segue só com teclado até o fim da aventura.
      const t = await teclado(page, (s) => s.cena === 'Final' && s.save.concluidas.includes('festa'), 240000);
      const s = await cc(page);
      ok('teclado', 'aventura inteira nível 1 só com Tab/Enter (bônus)', t.ok, `parou em ${s?.cena}, concluídas ${s?.save.concluidas.join(',')}, ${t.teclas} teclas`);
      // Menu de pausa pelo teclado: Tab até a casinha, Enter. Dá para chegar em "mapa"?
      await page.waitForTimeout(800);
      let f = await focoAtual(page); let g = 0;
      while (f && f.id !== 'casa' && g < 10) { await page.keyboard.press('Tab'); g++; f = await focoAtual(page); }
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const p1 = await cc(page);
      await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(200);
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      const p2 = await ativa(page); const hook = (await cc(page))?.cena;
      ok('teclado', 'pausa abre por Enter e fecha por Esc', p1?.cena === 'Pausa' && !p2.pausa, `abriu=${p1?.cena} depois: Pausa ativa=${p2.pausa}, cena=${p2.cena}`);
      ok('teclado', 'gancho de teste __cc acompanha a cena depois de sair da pausa', hook === p2.cena, `__cc.cena=${hook} × cena real=${p2.cena}`);
      await page.screenshot({ path: path.join(SAIDA, 'teclado-final.png') });
    }
    await ctx.close();
  }
};

// ---------------------------------------------------------------- 5. Movimento reduzido no mapa
async function zoomNoMapa(b, opcoes) {
  const { ctx, page, erros } = await novo(b, opcoes);
  await page.goto(`${ORIGEM}/?rapido&semvoz`);
  const r = await jogarAte(page, (s) => s.cena === 'Mapa', { limite: 90000 });
  let max = 1;
  for (let i = 0; i < 50; i++) { const z = await page.evaluate(() => window.__jogo.scene.getScene('Mapa').cameras.main.zoom).catch(() => 1); max = Math.max(max, z); await page.waitForTimeout(40); }
  const pref = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}').prefs?.movimentoReduzido, CHAVE);
  const shot = await page.screenshot();
  await ctx.close();
  return { max, chegou: !r.esgotou, erros, pref, shot };
}
casos.movimento = async (b) => {
  const a = await zoomNoMapa(b, { reducedMotion: 'reduce' });
  fs.writeFileSync(path.join(SAIDA, 'movimento-reduzido-mapa.png'), a.shot);
  ok('movimento', 'prefers-reduced-motion (save novo): mapa sem zoom', a.chegou && a.max <= 1.001 && a.erros.length === 0, `zoom máx ${a.max.toFixed(2)}, prefs.movimentoReduzido=${a.pref}`);
  const c = await zoomNoMapa(b, { reducedMotion: 'no-preference' });
  ok('movimento', 'controle sem preferência: mapa faz zoom (prova que a medida funciona)', c.max > 1.5, `zoom máx ${c.max.toFixed(2)}`);
  const d = await zoomNoMapa(b, { reducedMotion: 'reduce', save: { v: 1, ajuda: 1, prefs: { volume: 0, legendas: true, movimentoReduzido: false } } });
  fs.writeFileSync(path.join(SAIDA, 'movimento-reduzido-save-antigo.png'), d.shot);
  ok('movimento', 'prefers-reduced-motion com save já existente (prefs gravadas antes): mapa sem zoom', d.max <= 1.001, `zoom máx ${d.max.toFixed(2)} — a preferência do sistema só é lida ao criar o save`);
};

// ---------------------------------------------------------------- 6. Aba oculta suspende o áudio
async function ocultar(page, sim) {
  await page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, sim);
  await page.waitForTimeout(400);
}
casos.aba = async (b) => {
  const { ctx, page, erros } = await novo(b, { save: { v: 1, ajuda: 1, prefs: { volume: 0.8, legendas: true, movimentoReduzido: false } }, semSpeech: true });
  await page.goto(`${ORIGEM}/?semvoz`); await page.waitForFunction(() => !!window.__cc);
  await page.waitForTimeout(800);
  const s = await cc(page); const bb = s.alvos.find((a) => a.id === 'borboleta'); await clicar(page, bb, false);
  await page.waitForFunction(() => window.__ctxs[0]?.state === 'running', null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const antes = await page.evaluate(() => ({ st: window.__ctxs[0]?.state, legenda: document.getElementById('legenda').classList.contains('on'), n: window.__ctxs.length }));
  await ocultar(page, true);
  const oculto = await page.evaluate(() => ({ st: window.__ctxs[0]?.state, legenda: document.getElementById('legenda').classList.contains('on') }));
  await ocultar(page, false);
  const volta = await page.evaluate(() => ({ st: window.__ctxs[0]?.state }));
  ok('aba', 'aba oculta suspende o AudioContext e cancela a fala', antes.st === 'running' && oculto.st === 'suspended' && !oculto.legenda, `antes=${antes.st}/legenda ${antes.legenda} · oculta=${oculto.st}/legenda ${oculto.legenda}`);
  ok('aba', 'aba visível retoma o áudio', volta.st === 'running', `volta=${volta.st}`);
  // Aba oculta com o menu de pausa aberto: ao voltar o áudio deveria continuar pausado.
  await page.waitForTimeout(500);
  const s2 = await cc(page); const casa = s2.alvos.find((a) => a.id === 'casa'); await clicar(page, casa, false); await page.waitForTimeout(600);
  const p = await page.evaluate(() => ({ cena: window.__cc.cena, st: window.__ctxs[0]?.state }));
  await ocultar(page, true); await ocultar(page, false);
  const p2 = await page.evaluate(() => ({ cena: window.__cc.cena, st: window.__ctxs[0]?.state }));
  ok('aba', 'com a pausa aberta, voltar à aba mantém o áudio pausado', p.cena === 'Pausa' && p.st === 'suspended' && p2.st === 'suspended', `pausa: ${p.st} → depois de ocultar/mostrar: ${p2.st} (cena ${p2.cena})`);
  ok('aba', 'sem erros no console', erros.length === 0, erros.slice(0, 3).join(' | '));
  await ctx.close();
};

// ---------------------------------------------------------------- 7. Área do adulto (segurar 1,5 s)
async function abrirPausa(page, toque = false) {
  let casa = null;
  for (let i = 0; i < 60 && !casa; i++) { casa = (await ativa(page)).alvos.find((a) => a.id === 'casa'); if (!casa) await page.waitForTimeout(200); }
  await clicar(page, casa, toque);
  await page.waitForFunction(() => window.__jogo.scene.isActive('Pausa'), null, { timeout: 5000 });
  await page.waitForTimeout(300);
  return (await cc(page)).alvos;
}
const painelAberto = (page) => page.evaluate(() => document.getElementById('adulto').classList.contains('on'));
async function segurar(page, a, ms) { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); await page.waitForTimeout(250); }
casos.adulto = async (b) => {
  const dir = path.join(SAIDA, 'adulto'); fs.mkdirSync(dir, { recursive: true });
  const salvo = { v: 1, ajuda: 1, introVista: true, concluidas: quatro, instrumentos: quatro, fase: 'mapa', musicaSalva: true, motivos: { flores: ['amarela'], encaixes: ['circulo'], patinhos: 2, eco: [1] }, objetivos: { festa: { ouvidos: ['sino'] } }, prefs: { volume: 0, legendas: true, movimentoReduzido: true } };
  const { ctx, page, erros } = await novo(b, { save: salvo });
  await page.goto(`${ORIGEM}/?semvoz`); // tempo real (sem ?rapido): 1,5 s de verdade
  await page.waitForFunction(() => window.__cc?.cena === 'Mapa', null, { timeout: 15000 });
  let al = await abrirPausa(page); const cad = al.find((a) => a.id === 'adulto');
  ok('adulto', 'cadeado tem ≥ 64 px CSS', cad.d >= 64, `d=${cad.d.toFixed(0)} px`);
  await page.mouse.click(cad.x, cad.y); await page.waitForTimeout(300);
  const t0 = await painelAberto(page);
  for (let i = 0; i < 8; i++) { await page.mouse.click(cad.x, cad.y); await page.waitForTimeout(60); }
  const tRep = await painelAberto(page);
  await segurar(page, cad, 1000); const t1 = await painelAberto(page);
  await page.mouse.move(cad.x, cad.y); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.move(cad.x + 300, cad.y + 200); await page.waitForTimeout(900); await page.mouse.up(); await page.waitForTimeout(200);
  const tFora = await painelAberto(page);
  ok('adulto', 'toque curto, toques repetidos, 1,0 s e arrastar para fora não abrem', !t0 && !tRep && !t1 && !tFora, `curto=${t0} repetidos=${tRep} 1s=${t1} saiu=${tFora}`);
  await segurar(page, cad, 1750); const t2 = await painelAberto(page);
  await page.screenshot({ path: path.join(dir, 'painel-aberto.png') });
  ok('adulto', 'segurar 1,75 s abre a área do adulto', t2, `aberto=${t2}`);
  // Trocar o nível não apaga progresso.
  await page.check('#adulto input[name=nivel][value="3"]');
  const s3 = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), CHAVE);
  ok('adulto', 'trocar nível para 3 grava ajuda=3 e mantém o progresso', s3.ajuda === 3 && s3.concluidas.length === 4 && s3.objetivos?.festa?.ouvidos?.length === 1, `ajuda=${s3.ajuda} concluidas=${s3.concluidas} objetivos=${JSON.stringify(s3.objetivos)}`);
  // Painel sem links externos / formulário de dados.
  const html = await page.evaluate(() => document.getElementById('adulto').innerHTML);
  ok('adulto', 'painel sem links, e-mail ou campos de texto', !/<a\s|href=|type="?(text|email|tel)/i.test(html), '');
  // Enter dentro do painel (foco no volume): o jogo não pode sair da pausa por baixo do painel.
  await page.focus('#adulto input[name=volume]'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  const e1 = await page.evaluate(() => ({ painel: document.getElementById('adulto').classList.contains('on'), pausa: window.__jogo.scene.isActive('Pausa') }));
  await page.screenshot({ path: path.join(dir, 'enter-no-painel.png') });
  ok('adulto', 'Enter no painel: painel e pausa fecham juntos (sem painel órfão sobre o jogo)', e1.painel === e1.pausa, `painel aberto=${e1.painel} pausa ativa=${e1.pausa}`);
  if (e1.painel) { await page.click('#adulto button[type=submit]'); await page.waitForTimeout(500); }
  // Esc com o painel aberto
  if (!(await ativa(page)).pausa) await abrirPausa(page);
  await segurar(page, (await cc(page)).alvos.find((a) => a.id === 'adulto'), 1750);
  await page.focus('#adulto input[name=volume]'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const e2 = await page.evaluate(() => ({ painel: document.getElementById('adulto').classList.contains('on'), pausa: window.__jogo.scene.isActive('Pausa') }));
  await page.screenshot({ path: path.join(dir, 'esc-no-painel.png') });
  ok('adulto', 'Esc no painel: painel e pausa fecham juntos (sem painel órfão sobre o jogo)', e2.painel === e2.pausa, `painel aberto=${e2.painel} pausa ativa=${e2.pausa}`);
  if (e2.painel) { await page.click('#adulto button[type=submit]'); await page.waitForTimeout(500); }
  // "Ouvir a nossa música": o painel deve sair da frente.
  if (!(await ativa(page)).pausa) { al = await abrirPausa(page); }
  const cad2 = (await cc(page)).alvos.find((a) => a.id === 'adulto');
  await segurar(page, cad2, 1750);
  const temOuvir = (await painelAberto(page)) ? await page.$('#adulto [data-ouvir]') : null;
  if (temOuvir) {
    await temOuvir.click(); await page.waitForTimeout(2500);
    const o = await page.evaluate(() => ({ painel: document.getElementById('adulto').classList.contains('on'), cena: window.__jogo.scene.getScenes(true).map((x) => x.scene.key).find((k) => k !== 'Pausa') }));
    await page.screenshot({ path: path.join(dir, 'ouvir-musica.png') });
    ok('adulto', '"Ouvir a nossa música" leva à festa e o painel sai da frente', o.cena === 'Festa' && !o.painel, `cena=${o.cena} painel ainda aberto=${o.painel}`);
    if (o.painel) {
      await page.click('#adulto button[type=submit]'); await page.waitForTimeout(800);
      const o2 = await ativa(page);
      ok('adulto', 'depois de fechar o painel a festa responde ao toque', o2?.cena === 'Festa' && !o2.pausa && o2.alvos.length > 0, `cena=${o2?.cena} pausa=${o2.pausa} alvos=${o2?.alvos.map((a) => a.id).join(',')}`);
    }
  } else ok('adulto', '"Ouvir a nossa música" disponível com musicaSalva', false, 'botão ausente');
  ok('adulto', 'sem erros no console', erros.length === 0, erros.slice(0, 3).join(' | '));
  await ctx.close();
  // Toque real (CDP touchStart/touchEnd) segurando 1,75 s em retrato.
  const T = await novo(b, { vp: { width: 390, height: 844 }, toque: true, save: salvo });
  await T.page.goto(`${ORIGEM}/?semvoz`);
  await T.page.waitForFunction(() => window.__cc?.cena === 'Mapa', null, { timeout: 15000 });
  const alT = await abrirPausa(T.page, true); const c3 = alT.find((a) => a.id === 'adulto');
  const cdp = await T.ctx.newCDPSession(T.page);
  const pt = [{ x: c3.x, y: c3.y, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await T.page.waitForTimeout(500);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T.page.waitForTimeout(300);
  const curto = await painelAberto(T.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt }); await T.page.waitForTimeout(1750);
  const durante = await painelAberto(T.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T.page.waitForTimeout(300);
  await T.page.screenshot({ path: path.join(dir, 'toque-390x844.png') });
  ok('adulto', 'toque: 0,5 s não abre; segurar 1,75 s abre (390×844)', !curto && durante, `0,5s=${curto} 1,75s=${durante}`);
  await T.ctx.close();
};

// ---------------------------------------------------------------- 8. Rotação no meio da fase
casos.rotacao = async (b) => {
  const { ctx, page, erros } = await novo(b, { vp: { width: 844, height: 390 }, toque: true, save: { v: 1, ajuda: 2, introVista: true, prefs: { volume: 0, legendas: true, movimentoReduzido: false } } });
  await page.goto(`${ORIGEM}/?rapido&semvoz`);
  const r = await jogarAte(page, (s) => (s.save.objetivos?.jardim?.pedido ?? 0) >= 1, { toque: true, limite: 60000 });
  const antes = JSON.stringify(r.s?.save.objetivos?.jardim);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(1500);
  const s = await cc(page);
  await page.screenshot({ path: path.join(SAIDA, 'rotacao-jardim-retrato.png') });
  const fim = await jogarAte(page, (x) => x.save.concluidas.includes('jardim'), { toque: true, limite: 60000 });
  ok('rotacao', 'girar o aparelho no meio do jardim mantém o progresso e a fase termina', JSON.stringify(s?.save.objetivos?.jardim) === antes && !fim.esgotou && erros.length === 0, `antes=${antes} depois=${JSON.stringify(s?.save.objetivos?.jardim)} ${erros.slice(0, 2).join(' | ')}`);
  await ctx.close();
};

// ---------------------------------------------------------------- 9. Ouvintes acumulados (vazamento entre visitas)
casos.vazamento = async (b) => {
  const { ctx, page, erros } = await novo(b, { save: { v: 1, ajuda: 1, introVista: true, concluidas: ['jardim'], instrumentos: ['jardim'], fase: 'mapa', prefs: { volume: 0, legendas: true, movimentoReduzido: true } } });
  await page.goto(`${ORIGEM}/?rapido&semvoz`);
  await page.waitForFunction(() => window.__cc?.cena === 'Mapa');
  const contagens = [];
  for (let i = 0; i < 6; i++) {
    // Visita o jardim (livre) pelo mapa e volta pela pausa → mapa, só com cliques.
    await page.waitForFunction(() => window.__cc?.cena === 'Mapa' && window.__cc.alvos().some((a) => a.id === 'local-jardim'), null, { timeout: 15000 });
    let s = await cc(page); await clicar(page, s.alvos.find((a) => a.id === 'local-jardim'), false);
    await page.waitForFunction(() => window.__cc?.cena === 'Jardim', null, { timeout: 15000 });
    contagens.push(await page.evaluate(() => window.__jogo.scene.getScene('Jardim').events.listenerCount('update')));
    const al = await abrirPausa(page); await clicar(page, al.find((a) => a.id === 'mapa'), false);
  }
  ok('vazamento', 'ouvintes de update da cena não crescem a cada visita', contagens[contagens.length - 1] <= contagens[0], `listenerCount('update') por visita: ${contagens.join(', ')}`);
  ok('vazamento', 'sem erros no console', erros.length === 0, erros.slice(0, 3).join(' | '));
  await ctx.close();
};

// ---------------------------------------------------------------- 9b. Mira: tocar no centro informado de cada flor acerta aquela flor
casos.mira = async (b) => {
  const telas = [{ width: 1024, height: 768 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1366, height: 768 }];
  for (const vp of telas) for (const nivel of [1, 2]) {
    const { ctx, page, erros } = await novo(b, { vp, save: { v: 1, ajuda: nivel, introVista: true, objetivos: { jardim: { abertas: [], notas: [], pedido: 0, seq: 0, fezPrimeira: true } }, prefs: { volume: 0, legendas: true, movimentoReduzido: true } } });
    await page.goto(`${ORIGEM}/?rapido&semvoz`);
    await page.waitForFunction(() => window.__cc?.cena === 'Jardim' && window.__cc.alvos().some((a) => a.id.startsWith('flor-')), null, { timeout: 15000 });
    await page.waitForTimeout(700);
    const s = await cc(page); const pedido = s.proximo;
    const outras = s.alvos.filter((a) => a.id.startsWith('flor-') && a.id !== pedido);
    const falhas = [];
    for (const f of outras) {
      await page.mouse.click(f.x, f.y); await page.waitForTimeout(450);
      const d = await cc(page); const notas = d.save.objetivos?.jardim?.notas ?? [];
      const ult = notas[notas.length - 1];
      if (`flor-${ult}` !== f.id) falhas.push(`${f.id} em (${f.x.toFixed(0)},${f.y.toFixed(0)}) → respondeu ${ult ?? 'nada'} (pedido ${d.save.objetivos?.jardim?.pedido})`);
    }
    if (falhas.length) await page.screenshot({ path: path.join(SAIDA, `mira-${vp.width}x${vp.height}-n${nivel}.png`) });
    ok('mira', `${vp.width}×${vp.height} nível ${nivel}: toque no centro de cada flor não pedida acerta a própria flor`, falhas.length === 0 && erros.length === 0, falhas.join('; ') || outras.map((f) => f.id).join(','));
    await ctx.close();
  }
};

// ---------------------------------------------------------------- 10. Offline: todos os recursos do Boot vêm do cache (roda por último: derruba o servidor)
casos.offline = async (b, srv) => {
  const { ctx, page, erros } = await novo(b, { sw: 'allow', save: { v: 1, ajuda: 1, introVista: true, concluidas: ['jardim'], instrumentos: ['jardim'], fase: 'mapa', prefs: { volume: 0, legendas: true, movimentoReduzido: true } } });
  await page.goto(`${ORIGEM}/?semvoz`);
  await page.waitForFunction(async () => !!(await navigator.serviceWorker?.getRegistration())?.active, null, { timeout: 20000 }).catch(() => {});
  await page.waitForFunction(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n >= 100; }, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1000);
  const cdp = await ctx.newCDPSession(page); await cdp.send('Network.clearBrowserCache');
  const cache = await page.evaluate(async () => { const out = []; for (const n of await caches.keys()) { const c = await caches.open(n); for (const r of await c.keys()) out.push(r.url); } return out; });
  fs.writeFileSync(path.join(SAIDA, 'offline-cache.json'), JSON.stringify(cache, null, 1));
  srv.kill(); await new Promise((r) => setTimeout(r, 1000));
  const recarregou = await page.reload().then(() => true, () => false);
  await page.waitForTimeout(3000);
  const st = recarregou ? await page.evaluate(() => ({ cena: window.__cc?.cena, vale: window.__jogo?.textures.exists('vale'), faltando: ['vale', 'gigi-frente', 'patinho', 'xilofone'].filter((k) => !window.__jogo?.textures.exists(k)) })).catch((e) => ({ erro: e.message })) : null;
  await page.screenshot({ path: path.join(SAIDA, 'offline-mapa.png') });
  ok('offline', 'precache contém a ilustração do mapa (vale.jpg)', cache.some((u) => u.includes('vale.jpg')), `${cache.length} itens no cache; jpg: ${cache.filter((u) => u.endsWith('.jpg')).length}`);
  ok('offline', 'sem rede, o mapa abre com a ilustração do vale', st?.cena === 'Mapa' && st?.vale === true, JSON.stringify(st));
  ok('offline', 'erros sem rede', erros.length === 0, erros.slice(0, 3).join(' | '));
  await ctx.close();
};

(async () => {
  const srv = await servidor();
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ordem = ['rede', 'semvoz404', 'save', 'teclado', 'movimento', 'aba', 'adulto', 'rotacao', 'vazamento', 'mira', 'offline'].filter((n) => !FILTRO || FILTRO.split(',').includes(n));
  const tempos = {};
  for (const n of ordem) {
    const t = Date.now();
    try { await casos[n](b, srv); } catch (e) { ok(n, 'execução do caso', false, e.message.split('\n')[0]); }
    tempos[n] = Math.round((Date.now() - t) / 1000);
  }
  await b.close(); try { srv.kill(); } catch {}
  fs.writeFileSync(path.join(SAIDA, 'qa-resultado.json'), JSON.stringify({ tempos, resultados }, null, 1));
  const falhas = resultados.filter((r) => !r.ok).length;
  console.log(`\n${resultados.length - falhas}/${resultados.length} verificações QA passaram · tempos(s) ${JSON.stringify(tempos)}`);
  process.exit(falhas ? 1 : 0);
})();
