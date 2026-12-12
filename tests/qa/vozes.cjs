/* QA (Ultron): toda fala de src/content/pt-BR/falas.ts tem MP3 local e duração em duracoes.json,
   e a duração real (ffprobe) bate com a registrada. Também confere MP3 órfãos e o precache do build.
   Uso: node tests/qa/vozes.cjs <dir-de-evidencias> */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const RAIZ = path.resolve(__dirname, '../..');
const SAIDA = process.argv[2] || path.join(RAIZ, 'artifacts/qa/vozes');
fs.mkdirSync(SAIDA, { recursive: true });
const VOZ = path.join(RAIZ, 'public/assets/voz');
const fonte = fs.readFileSync(path.join(RAIZ, 'src/content/pt-BR/falas.ts'), 'utf8');
const ids = [...fonte.matchAll(/^\s*f\('([^']+)',\s*'([^']+)',\s*'((?:[^'\\]|\\.)*)'/gm)].map((m) => ({ id: m[1], quem: m[2], texto: m[3] }));
const dur = JSON.parse(fs.readFileSync(path.join(VOZ, 'duracoes.json'), 'utf8'));
let sw = '';
try { sw = fs.readFileSync(path.join(RAIZ, 'dist/sw.js'), 'utf8'); } catch { /* sem build */ }

const linhas = []; const problemas = [];
for (const f of ids) {
  const arq = path.join(VOZ, `${f.id}.mp3`);
  const existe = fs.existsSync(arq);
  let real = null;
  if (existe) {
    try { real = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arq]).toString().trim()); } catch { real = null; }
  }
  const reg = dur[f.id];
  const dif = real != null && reg != null ? Math.abs(real - reg) : null;
  const noPrecache = sw.includes(`assets/voz/${f.id}.mp3`);
  // Estimativa grosseira de leitura: fala muito curta para o texto sugere arquivo truncado/trocado.
  const minimo = 0.25 + f.texto.length * 0.03;
  const ok = existe && reg != null && real != null && dif <= 0.15 && real >= minimo && noPrecache;
  if (!existe) problemas.push(`${f.id}: MP3 ausente`);
  if (reg == null) problemas.push(`${f.id}: sem duração em duracoes.json`);
  if (dif != null && dif > 0.15) problemas.push(`${f.id}: duração registrada ${reg}s × real ${real.toFixed(2)}s`);
  if (real != null && real < minimo) problemas.push(`${f.id}: ${real.toFixed(2)}s parece curto para "${f.texto}"`);
  if (sw && !noPrecache) problemas.push(`${f.id}: fora do precache do service worker`);
  linhas.push({ id: f.id, quem: f.quem, existe, registrada: reg ?? null, real: real != null ? Number(real.toFixed(3)) : null, dif: dif != null ? Number(dif.toFixed(3)) : null, noPrecache, ok });
}
const orfaos = fs.readdirSync(VOZ).filter((x) => x.endsWith('.mp3')).map((x) => x.replace(/\.mp3$/, '')).filter((x) => !ids.some((f) => f.id === x));
const semFala = Object.keys(dur).filter((k) => !ids.some((f) => f.id === k));
if (orfaos.length) problemas.push(`MP3 sem fala: ${orfaos.join(', ')}`);
if (semFala.length) problemas.push(`duracoes.json com id sem fala: ${semFala.join(', ')}`);

const res = { falas: ids.length, mp3: fs.readdirSync(VOZ).filter((x) => x.endsWith('.mp3')).length, ok: problemas.length === 0, problemas, linhas };
fs.writeFileSync(path.join(SAIDA, 'vozes.json'), JSON.stringify(res, null, 1));
console.log(`${ids.length} falas, ${res.mp3} MP3, ${problemas.length} problema(s)`);
problemas.forEach((p) => console.log('  ✘ ' + p));
process.exit(problemas.length ? 1 : 0);
