/* QA (Ultron): mesmas escolhas → mesma música; escolhas diferentes no jardim → música diferente.
   Duas partidas idênticas (nível 1) em telas diferentes e uma partida que toca a flor vermelha
   antes da amarela. Compara window.__assinatura(motivos).
   Uso: NODE_PATH=$(npm root -g) node tests/qa/musica.cjs <dir> */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '../..');
const SAIDA = path.resolve(process.argv[2] || path.join(RAIZ, 'artifacts/qa/local'));
const PORTA = Number(process.env.PORTA || 4173);
const ORIGEM = `http://localhost:${PORTA}`;
fs.mkdirSync(SAIDA, { recursive: true });

const cc = (page) => page.evaluate(() => { const c = window.__cc; if (!c) return null; return { cena: c.cena, alvos: c.alvos(), proximo: c.proximo ? c.proximo() : null, save: JSON.parse(JSON.stringify(c.save)) }; }).catch(() => null);

async function partida(b, vp, vermelhaAntes) {
  const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block' });
  const page = await ctx.newPage(); const erros = []; page.on('pageerror', (e) => erros.push(e.message));
  await page.addInitScript(() => { if (!localStorage.getItem('cancaoCastelo.v1')) localStorage.setItem('cancaoCastelo.v1', JSON.stringify({ v: 1, ajuda: 1, prefs: { volume: 0, legendas: true, movimentoReduzido: true } })); try { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); } catch {} });
  await page.goto(`${ORIGEM}/?rapido&semvoz`);
  let tocouVermelha = false; const t0 = Date.now(); let notasJardim = null;
  while (Date.now() - t0 < 240000) {
    const s = await cc(page); if (!s) { await page.waitForTimeout(150); continue; }
    if (s.cena === 'Jardim' && s.save.objetivos?.jardim) notasJardim = s.save.objetivos.jardim.notas;
    if (s.cena === 'Final' && s.save.concluidas.includes('festa')) break;
    if (vermelhaAntes && !tocouVermelha && s.cena === 'Jardim' && s.proximo === 'flor-amarela') {
      // Espera as flores terminarem de crescer (o alvo nasce com escala 0,01) antes de explorar.
      await page.waitForTimeout(Number(process.env.ESPERA_VERMELHA ?? 1500));
      const v = (await cc(page)).alvos.find((a) => a.id === 'flor-vermelha');
      if (v) { await page.mouse.click(v.x, v.y); tocouVermelha = true; await page.waitForTimeout(700); continue; }
    }
    const a = s.proximo && s.alvos.find((x) => x.id === s.proximo);
    if (!a) { await page.waitForTimeout(120); continue; }
    await page.mouse.click(a.x, a.y); await page.waitForTimeout(90);
  }
  const fim = await cc(page);
  const ass = await page.evaluate((m) => window.__assinatura(m), fim.save.motivos);
  await ctx.close();
  return { vp: `${vp.width}x${vp.height}`, vermelhaAntes, motivos: fim.save.motivos, assinatura: ass, notasJardim, erros };
}

(async () => {
  const srv = spawn(path.join(RAIZ, 'node_modules/.bin/vite'), ['preview', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'pipe' });
  for (let i = 0; i < 80; i++) { try { await fetch(`${ORIGEM}/`); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const b = await chromium.launch();
  const A = await partida(b, { width: 1024, height: 768 }, false);
  const A2 = await partida(b, { width: 390, height: 844 }, false);
  const B = await partida(b, { width: 1024, height: 768 }, true);
  await b.close(); srv.kill();
  const r = {
    mesmasEscolhasMesmaMusica: A.assinatura === A2.assinatura,
    vermelhaMudaMusica: A.assinatura !== B.assinatura,
    vermelhaEntrouNosMotivos: (B.motivos.flores || []).includes('vermelha'),
    partidas: { A, A2, B }
  };
  fs.writeFileSync(path.join(SAIDA, 'musica.json'), JSON.stringify(r, null, 1));
  console.log(`${r.mesmasEscolhasMesmaMusica ? '✔' : '✘'} mesmas escolhas → mesma música (${A.vp} × ${A2.vp})`);
  console.log(`${r.vermelhaMudaMusica ? '✔' : '✘'} flor vermelha antes da amarela muda a música — flores A=${JSON.stringify(A.motivos.flores)} B=${JSON.stringify(B.motivos.flores)} notas no jardim B=${JSON.stringify(B.notasJardim)}`);
  console.log(`${r.vermelhaEntrouNosMotivos ? '✔' : '✘'} flor explorada entra no motivo do sino`);
  console.log(`erros: ${[...A.erros, ...A2.erros, ...B.erros].length}`);
  process.exit(r.mesmasEscolhasMesmaMusica && r.vermelhaMudaMusica ? 0 : 1);
})();
