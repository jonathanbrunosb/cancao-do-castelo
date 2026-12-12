/* QA (Ultron) — reproduz CC-001: o service worker do build não consegue fazer o precache.
   Captura, via CDP, o erro de instalação do SW e confere o Cache Storage; depois derruba o
   servidor (de verdade, pelo PID do vite) e tenta recarregar.
   Uso: NODE_PATH=$(npm root -g) node tests/qa/offline-sw.cjs <dir> */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.resolve(__dirname, '../..');
const SAIDA = path.resolve(process.argv[2] || path.join(RAIZ, 'artifacts/qa/local'));
const PORTA = Number(process.env.PORTA || 4173);
const ORIGEM = `http://localhost:${PORTA}`;
fs.mkdirSync(SAIDA, { recursive: true });

(async () => {
  if (await fetch(`${ORIGEM}/`).then(() => true, () => false)) throw new Error(`porta ${PORTA} ocupada`);
  const srv = spawn(path.join(RAIZ, 'node_modules/.bin/vite'), ['preview', '--port', String(PORTA), '--strictPort'], { cwd: RAIZ, stdio: 'ignore', detached: true });
  for (let i = 0; i < 80; i++) { try { await fetch(`${ORIGEM}/`); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1024, height: 768 } });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  const errosSW = []; cdp.on('ServiceWorker.workerErrorReported', (e) => errosSW.push(e.errorMessage.errorMessage));
  await cdp.send('ServiceWorker.enable');
  await page.goto(`${ORIGEM}/?semvoz`);
  await page.waitForTimeout(10000);
  const caches = await page.evaluate(async () => { let n = 0; const ks = await self.caches.keys(); for (const k of ks) n += (await (await self.caches.open(k)).keys()).length; return { ks, n }; });
  await cdp.send('Network.clearBrowserCache');
  try { process.kill(-srv.pid, 'SIGTERM'); } catch { srv.kill(); } await new Promise((r) => setTimeout(r, 1500));
  const fora = await fetch(`${ORIGEM}/`).then(() => false, () => true);
  const recarregou = await page.reload().then(() => 'ok', (e) => e.message.split('\n')[0]);
  await page.waitForTimeout(2500);
  const cena = await page.evaluate(() => window.__cc?.cena ?? null).catch(() => null);
  await page.screenshot({ path: path.join(SAIDA, 'offline-sw.png') });
  await b.close();
  const r = { errosSW, caches, servidorForaDoAr: fora, recarregou, cena, ok: errosSW.length === 0 && caches.n >= 60 && fora && cena !== null };
  fs.writeFileSync(path.join(SAIDA, 'offline-sw.json'), JSON.stringify(r, null, 1));
  console.log(`${r.ok ? '✔' : '✘'} offline: erros do SW=${errosSW.length}; itens em cache=${caches.n}; servidor fora=${fora}; recarga=${recarregou}; cena=${cena}`);
  errosSW.forEach((e) => console.log('   SW: ' + e.slice(0, 300)));
  process.exit(r.ok ? 0 : 1);
})();
