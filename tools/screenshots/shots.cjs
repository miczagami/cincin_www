const { chromium, devices } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
// live.json and ids.json are written by live.mjs and all.mjs
const live = JSON.parse(fs.readFileSync(__dirname + '/live.json'));
const ids = JSON.parse(fs.readFileSync(__dirname + '/ids.json'));
const DSF = Number(process.env.DSF || 1);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const OUT = __dirname + '/' + (process.env.OUT || 'shots');
fs.mkdirSync(OUT, { recursive: true });
const want = (n) => !ONLY || ONLY.includes(n);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: DSF });
  // The API never sends rankChange (frontend issue filed), so every standings row reads "↓NaN".
  // Fill in "no change", which is what the screen shows once that is fixed.
  await ctx.route(/\/api\/clubs\/[^/]+(\/leaderboard)?(\?.*)?$/, async (route) => {
    const res = await route.fetch(); let body = await res.json();
    const fix = (o) => { if (Array.isArray(o)) o.forEach(fix); else if (o && typeof o === 'object') { if ('rank' in o && 'totalScore' in o && o.rankChange === undefined) o.rankChange = 0; Object.values(o).forEach(fix); } };
    fix(body); await route.fulfill({ response: res, json: body });
  });
  const p = await ctx.newPage();
  await p.goto('http://localhost:3000/auth/login');
  await p.locator('input[type="email"]').fill('host@test.com');
  await p.locator('input[type="password"]').fill('TestPass1');
  await p.getByRole('button', { name: /sign in/i }).click();
  await p.waitForURL(u => !u.pathname.startsWith('/auth/login'));
  await p.waitForTimeout(1500);
  const shot = async (name, path, prep) => {
    if (!want(name)) return;
    if (path) await p.goto('http://localhost:3000' + path);
    await p.waitForLoadState('networkidle').catch(() => {});
    await p.waitForTimeout(1200);
    if (prep) await prep();
    await p.screenshot({ path: `${OUT}/${name}.png` });
    console.log('shot', name, p.url());
  };
  await shot('home', '/');
  await shot('scan-confirm', '/scan/search', async () => { await p.locator('input').first().fill('Ironbark'); await p.getByText('Ironbark Ridge Cabernet Shiraz').first().click(); await p.waitForURL(/scan\/confirm/); await p.waitForTimeout(2500); });
  await shot('setup', '/scan/search', async () => { await p.locator('input').first().fill('Ironbark'); await p.getByText('Ironbark Ridge Cabernet Shiraz').first().click(); await p.waitForURL(/scan\/confirm/); await p.waitForTimeout(1500); await p.getByRole('button', { name: /confirm/i }).first().click(); await p.waitForURL(/game\/setup/); await p.waitForTimeout(4500); });
  await shot('setup-2', '/scan/search', async () => { await p.locator('input').first().fill('Ironbark'); await p.getByText('Ironbark Ridge Cabernet Shiraz').first().click(); await p.waitForURL(/scan\/confirm/); await p.waitForTimeout(1500); await p.getByRole('button', { name: /confirm/i }).first().click(); await p.waitForURL(/game\/setup/); await p.waitForTimeout(4500); await p.mouse.wheel(0, 460); await p.waitForTimeout(800); });
  await shot('open', '/game/open');
  await shot('lobby', '/game/open', async () => { await p.getByRole('button', { name: /back to lobby/i }).first().click(); await p.waitForURL(/game\/lobby/); await p.waitForTimeout(2000); });
  await shot('club', `/clubs/${ids.FNV}`);
  await shot('season-end', `/clubs/${ids.TTC}/season-end/${ids.endedSeason}`);
  await shot('palate', '/palate/profile');
  await shot('palate-2', '/palate/profile', async () => { await p.mouse.wheel(0, 520); await p.waitForTimeout(1500); });
  await shot('wrapped', '/palate/wrapped');
  await shot('results', `/game/results/${ids.lastGame}`);
  await shot('results-wheel', `/game/results/${ids.lastGame}`, async () => { await p.getByRole('tab', { name: /wheel/i }).or(p.getByText('Wheel', { exact: true })).first().click(); await p.waitForTimeout(1500); });
  if (want('play')) {
    const gid = execFileSync('node', [__dirname + '/playgame.mjs']).toString().trim().split('\n').pop();
    await shot('play', `/game/play/${gid}`, async () => { await p.waitForTimeout(2500); });
    fs.writeFileSync(__dirname + '/playgame.txt', gid);
  }
  await b.close();
})();
