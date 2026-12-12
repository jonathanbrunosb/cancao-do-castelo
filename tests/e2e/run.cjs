/* Testes de navegador: completa os três níveis só com toques, sem áudio e sem arrastar,
   em quatro tamanhos de tela; captura cenas; verifica alvos, saída/retorno, toques rápidos,
   offline, áudio duplicado e diferença musical entre duas partidas.
   Uso: npm run build && npm run test:e2e   (Chromium do Playwright) */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '../..');
const SAIDA = path.join(RAIZ, 'artifacts/e2e');
const PORTA = Number(process.env.PORTA) || 4173;
const REAL = !!process.env.REAL; // velocidade normal e arquivos de voz de verdade
const URL = `http://localhost:${PORTA}/${REAL ? "" : "?rapido&semvoz"}`;
const resultados = [];
const ok = (nome, cond, info = '') => { resultados.push({ nome, ok: !!cond, info }); console.log(`${cond ? '✔' : '✘'} ${nome}${info ? ' — ' + info : ''}`); };

const noAr = () => fetch(`http://localhost:${PORTA}/`).then(() => true, () => false);
async function servidor() {
  if (await noAr()) throw new Error(`porta ${PORTA} ocupada por outro servidor: encerre-o antes do teste`);
  const p = spawn(process.execPath, [path.join(RAIZ, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'ignore', detached: true });
  p.parar = () => { try { process.kill(-p.pid, 'SIGTERM'); } catch { try { p.kill('SIGTERM'); } catch { /* já encerrado */ } } };
  for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${PORTA}/`); return p; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  throw new Error('preview não subiu');
}

const cc = (page) => page.evaluate(() => { const c = window.__cc; if (!c) return null; return { cena: c.cena, alvos: c.alvos(), proximo: c.proximo ? c.proximo() : null, livre: c.livre ? c.livre() : false, save: JSON.parse(JSON.stringify(c.save)) }; });

async function tocar(page, alvo, toque) {
  if (toque) await page.touchscreen.tap(alvo.x, alvo.y); else await page.mouse.click(alvo.x, alvo.y);
}

/** Joga seguindo apenas os objetos do mundo, até a festa terminar. */
async function jogar(page, { nivel, vp, nome, toque, extras = {} }) {
  const dir = path.join(SAIDA, nome); fs.mkdirSync(dir, { recursive: true });
  const capturadas = new Set(); const problemasAlvo = new Set(); let toques = 0; let ultimaCena = '';
  const t0 = Date.now(); let saiuVoltou = false; let rapidos = false; let explorou = false; let improv = 0;
  while (Date.now() - t0 < (REAL ? 1200000 : 240000)) {
    const s = await cc(page);
    if (!s) { await page.waitForTimeout(150); continue; }
    if (s.cena !== ultimaCena) { ultimaCena = s.cena; await page.waitForTimeout(500); }
    if (!capturadas.has(s.cena) && s.cena !== 'Pausa') { await page.waitForTimeout(400); await page.screenshot({ path: path.join(dir, `${s.cena}.png`) }); capturadas.add(s.cena); }
    for (const a of s.alvos) {
      if (a.d < 63.5) problemasAlvo.add(`${s.cena}/${a.id} pequeno (${a.d.toFixed(0)}px)`);
      if (a.x - a.d / 4 < 0 || a.y - a.d / 4 < 0 || a.x + a.d / 4 > vp.width || a.y + a.d / 4 > vp.height) problemasAlvo.add(`${s.cena}/${a.id} cortado (${a.x.toFixed(0)},${a.y.toFixed(0)})`);
    }
    for (let i = 0; i < s.alvos.length; i++) for (let j = i + 1; j < s.alvos.length; j++) {
      const A = s.alvos[i], B = s.alvos[j];
      if (Math.hypot(A.x - B.x, A.y - B.y) < Math.min(A.d, B.d) / 2) problemasAlvo.add(`${s.cena}: ${A.id} encobre ${B.id}`);
    }
    if (s.cena === 'Final' && s.save.concluidas.includes('festa')) break;
    // Partida alternativa: explora a flor vermelha antes do pedido (muda as notas da festa).
    if (extras.explorar && !explorou && s.cena === 'Jardim' && s.proximo && s.proximo.startsWith('flor-')) {
      const v = s.alvos.find((a) => a.id === 'flor-vermelha'); if (v) { await tocar(page, v, toque); explorou = true; await page.waitForTimeout(300); continue; }
    }
    // Improviso no bosque: a partida alternativa toca outra melodia (agudo, agudo, médio, grave).
    if (extras.explorar && s.cena === 'Eco' && s.livre && s.proximo) {
      const id = `cogumelo-${[2, 2, 1, 0][improv++ % 4]}`; const c = s.alvos.find((a) => a.id === id);
      if (c) { await tocar(page, c, toque); toques++; await page.waitForTimeout(350); continue; }
    }
    if (process.env.DEBUG && Date.now() % 3000 < 130) console.log(s.cena, s.proximo, s.alvos.map((a) => a.id).join(','));
    if (!s.proximo) { await page.waitForTimeout(120); continue; }
    const alvo = s.alvos.find((a) => a.id === s.proximo);
    if (!alvo) { await page.waitForTimeout(120); continue; }
    await tocar(page, alvo, toque); toques++;
    // Toques rápidos repetidos no mesmo patinho: não pode contar em dobro.
    if (extras.rapidos && !rapidos && s.cena === 'Lago' && alvo.id.startsWith('folha-')) {
      rapidos = true;
      for (let i = 0; i < 6; i++) { await tocar(page, alvo, toque); await page.waitForTimeout(40); } // martelando a mesma folha
      await page.waitForTimeout(800);
      const s2 = await cc(page); const pat = s2.alvos.find((a) => a.id === `filhote-${alvo.id.split('-')[1]}`);
      for (let i = 0; i < 6 && pat; i++) { await tocar(page, pat, toque); await page.waitForTimeout(40); } // e o patinho já achado
      const s3 = await cc(page);
      ok(`${nome}: toques rápidos contam uma vez`, !!pat && (s3.save.objetivos.lago?.achados ?? []).length === 1, JSON.stringify(s3.save.objetivos.lago));
    }
    // Saída e retorno no meio da fase: casinha → mapa → volta ao local; progresso mantido.
    if (extras.sairVoltar && !saiuVoltou && ['Ponte', 'Lago', 'Eco'].includes(s.cena)) {
      await page.waitForTimeout(600);
      const antes = (await cc(page)).save.objetivos;
      const chave = { Ponte: 'ponte', Lago: 'lago', Eco: 'bosque' }[s.cena];
      if (antes[chave]) {
        saiuVoltou = true;
        const casa = (await cc(page)).alvos.find((a) => a.id === 'casa'); await tocar(page, casa, toque); await page.waitForTimeout(300);
        const pausa = await cc(page); const mapa = pausa.alvos.find((a) => a.id === 'mapa'); await tocar(page, mapa, toque);
        await page.waitForFunction(() => window.__cc?.cena === 'Mapa', null, { timeout: 8000 });
        const depois = (await cc(page)).save.objetivos;
        ok(`${nome}: saída no meio de ${s.cena} mantém o progresso`, JSON.stringify(depois[chave]) === JSON.stringify(antes[chave]), JSON.stringify(depois[chave]));
      }
    }
    await page.waitForTimeout(80);
  }
  const fim = await cc(page);
  ok(`${nome}: completa o nível ${nivel}`, fim?.cena === 'Final' && fim.save.concluidas.length === 5, `${toques} toques, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  ok(`${nome}: alvos ≥ 64 px, espaçados e dentro da tela`, problemasAlvo.size === 0, [...problemasAlvo].slice(0, 6).join('; '));
  return fim;
}

(async () => {
  fs.rmSync(SAIDA, { recursive: true, force: true }); fs.mkdirSync(SAIDA, { recursive: true });
  const srv = await servidor();
  const b = await chromium.launch();
  const execucoes = [
    { nome: '390x844-nivel1', vp: { width: 390, height: 844 }, nivel: 1, toque: true, extras: { rapidos: false } },
    { nome: '844x390-nivel2', vp: { width: 844, height: 390 }, nivel: 2, toque: true, extras: { sairVoltar: true, rapidos: true } },
    { nome: '1366x768-nivel3', vp: { width: 1366, height: 768 }, nivel: 3, toque: false, extras: {} },
    { nome: '1024x768-nivel1-explorando', vp: { width: 1024, height: 768 }, nivel: 1, toque: false, extras: { explorar: true } }
  ];
  const motivos = {};
  for (const e of execucoes.filter((x) => !process.env.SO || x.nome.includes(process.env.SO))) {
    const ctx = await b.newContext({ viewport: e.vp, hasTouch: e.toque, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const erros = []; page.on('pageerror', (x) => erros.push(x.message)); page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
    await page.addInitScript((n) => {
      if (!localStorage.getItem('cancaoCastelo.v1')) localStorage.setItem('cancaoCastelo.v1', JSON.stringify({ v: 1, ajuda: n, prefs: { volume: 0, legendas: true, movimentoReduzido: false } }));
      try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {} // aparelho sem voz instalada
    }, e.nivel);
    await page.goto(URL);
    const fim = await jogar(page, e);
    motivos[e.nome] = fim?.save.motivos;
    const diag = await page.evaluate(() => window.__diag);
    ok(`${e.nome}: sem fala sobreposta`, diag.maxVozesSimultaneas <= 1, `máx ${diag.maxVozesSimultaneas}`);
    ok(`${e.nome}: no máximo um loop musical`, diag.maxLoops <= 1, `máx ${diag.maxLoops}`);
    ok(`${e.nome}: sem erros no console`, erros.length === 0, erros.slice(0, 3).join(' | '));
    // Depois dos créditos a criança continua brincando: palco → festa livre → instrumento responde.
    if (e.nivel === 1 && !e.extras.explorar) {
      const s = await cc(page); const palco = s?.alvos.find((a) => a.id === 'palco');
      if (!palco) { ok(`${e.nome}: brinca depois dos créditos`, false, 'não chegou ao final'); await ctx.close(); continue; }
      await tocar(page, palco, e.toque);
      await page.waitForFunction(() => window.__cc?.cena === 'Festa', null, { timeout: 8000 }); await page.waitForTimeout(500);
      const f = await cc(page); const inst = f.alvos.filter((a) => a.id.startsWith('obj-'));
      ok(`${e.nome}: brinca depois dos créditos`, inst.length === 4, inst.map((a) => a.id).join(','));
    }
    await ctx.close();
  }
  if (process.env.SO) { await b.close(); srv.parar(); process.exit(resultados.some((r) => !r.ok) ? 1 : 0); }
  // Duas partidas com escolhas diferentes mudam a música da festa.
  const p = await b.newPage();
  await p.goto(URL); await p.waitForFunction(() => !!window.__assinatura);
  const a1 = await p.evaluate((m) => window.__assinatura(m), motivos['390x844-nivel1']);
  const a2 = await p.evaluate((m) => window.__assinatura(m), motivos['1024x768-nivel1-explorando']);
  fs.writeFileSync(path.join(SAIDA, 'musicas.json'), JSON.stringify({ partidaA: { motivos: motivos['390x844-nivel1'], notas: a1 }, partidaB: { motivos: motivos['1024x768-nivel1-explorando'], notas: a2 } }, null, 1));
  ok('Duas partidas diferentes geram músicas diferentes', !!a1 && !!a2 && a1 !== a2, `A: ${JSON.stringify(motivos['390x844-nivel1'])} · B: ${JSON.stringify(motivos['1024x768-nivel1-explorando'])}`);
  // Offline após o primeiro carregamento completo (service worker do build).
  const ctx = await b.newContext({ viewport: { width: 1024, height: 768 } });
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${PORTA}/`);
  await pg.waitForFunction(async () => { const r = await navigator.serviceWorker?.getRegistration(); return !!r?.active; }, null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  // Sem rede: o servidor sai do ar (a emulação offline do Chromium também bloqueia o service worker).
  srv.parar(); for (let i = 0; i < 20 && (await noAr()); i++) await new Promise((r) => setTimeout(r, 250));
  const servidorCaiu = !(await noAr());
  const recarregou = await pg.reload().then(() => true, () => false); await pg.waitForTimeout(2500);
  const off = recarregou ? await pg.evaluate(() => window.__cc?.cena ?? null).catch(() => null) : null;
  ok('Abre offline depois do primeiro carregamento', servidorCaiu && off === 'Jardim', `servidor fora do ar: ${servidorCaiu}; cena: ${off}`);
  await pg.screenshot({ path: path.join(SAIDA, 'offline.png') });
  await ctx.close();
  await b.close(); srv.parar();
  fs.writeFileSync(path.join(SAIDA, 'resultado.json'), JSON.stringify(resultados, null, 1));
  const falhas = resultados.filter((r) => !r.ok).length;
  console.log(`\n${resultados.length - falhas}/${resultados.length} verificações passaram`);
  process.exit(falhas ? 1 : 0);
})();
