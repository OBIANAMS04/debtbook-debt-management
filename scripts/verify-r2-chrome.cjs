// End-to-end check of the Release 2 workspace screens in real Chrome.
//   node scripts/verify-r2-chrome.cjs STORY-006 STORY-007 ...      (no arguments = every story below)
// Serves the repo over http on localhost (a secure context, so WebCrypto works), exercises each acceptance criterion in
// the UI, screenshots framework/screens/r2-STORY-0nn.png, and checks text overflow at 1440x900 and 390x844 and console
// errors. Needs Playwright: set PLAYWRIGHT_PATH, or it uses the local rec-tools copy.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH ?? 'C:/Users/obiki/Documents/AINWINTRVWSTFFS!!/rec-tools/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'framework/screens');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p.endsWith('/') ? `${p}index.html` : p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    res.end(buf);
  });
});

const ALL = ['STORY-006', 'STORY-007', 'STORY-005', 'STORY-008', 'STORY-009', 'STORY-011', 'STORY-010', 'STORY-012', 'STORY-014', 'STORY-015', 'STORY-016', 'STORY-017', 'STORY-018', 'STORY-019'];
const SCREEN_OF = { 'STORY-006': 'security', 'STORY-007': 'compliance', 'STORY-005': 'advanced', 'STORY-008': 'scoring', 'STORY-009': 'forecasting', 'STORY-011': 'forecasting', 'STORY-010': 'lifecycle', 'STORY-012': 'training', 'STORY-014': 'records', 'STORY-015': 'accounting', 'STORY-016': 'support', 'STORY-017': 'docs', 'STORY-018': 'disclosures', 'STORY-019': 'platform' };
const want = new Set(process.argv.slice(2).length ? process.argv.slice(2) : ALL);
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${String(detail).slice(0, 220)}` : ''}`); };

// Story sections. Each gets the helpers and runs only if asked for. Order matters only where noted.
const SECTIONS = [];
const section = (id, fn) => SECTIONS.push({ id, fn });

section('STORY-006', async ({ page, go, actAs, msg, tableText, shot }) => {
  await go('security');
  await actAs('p108');
  for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Request record' }).click();
  let t = await msg('security').innerText();
  check('STORY-006 AC1: unauthorized data access denied (vendor staff)', /Access denied/.test(t), t);
  let log = await tableText('Security event log');
  check('STORY-006 AC1: third refusal raises a breach alert and locks the account', /Possible security breach: 3 refused data requests/.test(log) && (await page.locator('main').innerText()).includes('Locked accounts'));
  await actAs('p106');
  await page.getByLabel('Collection').selectOption('people');
  await page.getByLabel('Record id').fill('p103');
  await page.getByRole('button', { name: 'Request record' }).click();
  t = await page.locator('main').innerText();
  check('STORY-006 AC1: authorized auditor granted, identity reference masked', /Access granted with identity_reference masked/.test(t) && t.includes('••••77'));
  await actAs('p107');
  const send = async () => { await page.getByRole('button', { name: 'Send encrypted' }).click(); await page.waitForFunction(() => /Sent encrypted with AES-GCM-256/.test(document.querySelector('#flash-security')?.innerText ?? '')); };
  await send();
  t = await page.locator('main').innerText();
  check('STORY-006 AC2: transmission encrypted (AES-GCM-256), no plaintext on the wire, decrypts at far end', /Plaintext on the wire\?\s*No/.test(t) && /Matches what was sent/.test(t), (t.match(/key k-[0-9a-f]+/) || [''])[0]);
  await page.getByRole('button', { name: 'Simulate tampering in transit' }).click();
  await page.waitForFunction(() => /Integrity failure/.test(document.querySelector('#flash-security')?.innerText ?? ''));
  check('STORY-006 AC2 failure: tampering in transit detected and rejected', true);
  await page.getByRole('button', { name: 'Simulate an encryption failure' }).click();
  await page.waitForFunction(() => /Encryption failure/.test(document.querySelector('#flash-security')?.innerText ?? ''));
  check('STORY-006 AC2 failure: encryption failure sends nothing', true);
  await page.getByRole('button', { name: 'Clear lockout' }).click();
  log = await tableText('Security event log');
  check('STORY-006 AC3: security events logged', /Data access denied/.test(log) && /Possible security breach: 3 refused/.test(log) && /Data access granted/.test(log) && /encrypted with AES-GCM-256/.test(log) && /altered in transit/.test(log) && /no unencrypted fallback/.test(log) && /cleared by an administrator/.test(log));
  await go('integration');
  await page.getByRole('button', { name: 'Run integration now' }).click();
  await page.waitForFunction(() => /Job finished: \d+ created/.test(document.querySelector('#flash-integration')?.innerText ?? ''), null, { timeout: 20000 });
  check('STORY-006 AC2: TxDOT integration attempts are sent encrypted', /accepted \(\d+ ms\), encrypted AES-GCM-256/.test(await tableText('Integration attempt log')));
  await go('security');
  await send();
  await shot('r2-STORY-006.png');
});

section('STORY-007', async ({ page, go, actAs, msg, tableText, shot, reset }) => {
  await go('compliance');
  await actAs('p101');
  await page.getByRole('button', { name: 'Conduct audit' }).click();
  let t = await msg('compliance').innerText();
  check('STORY-007 failure: unauthorized audit access refused (debt manager)', /Not allowed: the debt manager role may not conduct compliance audits/.test(t), t);
  await actAs('p106');
  await page.getByRole('button', { name: 'Conduct audit' }).click();
  await page.waitForFunction(() => /Compliance report cr-\d+ generated/.test(document.querySelector('#flash-compliance')?.innerText ?? ''));
  t = await page.locator('main').innerText();
  check('STORY-007 AC1: audit request generates a compliance report (checks, findings, SHA-256 digest)', /Audit trail completeness/.test(t) && /event notice for do102/.test(t) && /[0-9a-f]{64}/.test(t));
  await page.getByRole('button', { name: 'Verify digest' }).click();
  await page.waitForFunction(() => /Digest verified/.test(document.querySelector('#flash-compliance')?.innerText ?? ''));
  check('STORY-007 AC1: digest verifies', true);
  await page.getByRole('button', { name: 'Simulate an unaudited change (test)' }).click();
  await page.getByRole('button', { name: 'Conduct audit' }).click();
  await page.waitForFunction(() => /missing-audit-data flag/.test(document.querySelector('#flash-compliance')?.innerText ?? ''));
  t = await page.locator('main').innerText();
  check('STORY-007 AC2: missing audit data flagged', /Missing audit data — 1 flag/.test(t) && /Debt do103 .* but the change has no audit entry/.test(t));
  const log = await tableText('Compliance report log');
  check('STORY-007 AC3: audit reports logged with timestamps and user ids', (log.match(/p106/g) || []).length >= 2 && /Leah Okafor/.test(log) && /Dec \d+, 2026/.test(log));
  await shot('r2-STORY-007.png');
  await reset(); // the unaudited-change test altered do103
});

section('STORY-005', async ({ page, go, actAs, msg, tableText, shot }) => {
  await go('advanced');
  await actAs('p108');
  await page.getByRole('button', { name: 'Apply advanced analytics' }).click();
  check('STORY-005 failure: unauthorized analytics access refused (vendor staff)', /may not apply advanced analytics/.test(await msg('advanced').innerText()));
  await actAs('p103');
  await page.getByLabel('As of').fill('2026-12-10');
  await page.getByRole('button', { name: 'Apply advanced analytics' }).click();
  const t = await page.locator('main').innerText();
  check('STORY-005 AC1: detailed insights provided', /Concentration is high \(HHI 3,353\)/.test(t) && /Weighted average interest rate 3.53%/.test(t) && /Balance-weighted coverage is 2.48x/.test(t));
  const gaps = await page.locator('[aria-label="Data gaps"]').innerText();
  check('STORY-005 AC2: data gaps highlighted per debt and field', /interest rate is missing/.test(gaps) && /coverage ratio is missing/.test(gaps) && /there is no payment schedule/.test(gaps));
  const log = await tableText('Analytics usage log');
  check('STORY-005 AC3: usage logged with user actions', /Marcus Bell \(p103\)/.test(log) && /applied advanced analytics/.test(log) && /refused/.test(log));
  await shot('r2-STORY-005.png');
});

section('STORY-008', async ({ page, go, actAs, msg, tableText, shot }) => {
  await go('scoring');
  await actAs('p108');
  await page.getByRole('button', { name: 'Load Firm C' }).click();
  await page.getByRole('button', { name: 'Evaluate submission' }).click();
  check('STORY-008 failure: unauthorized scoring refused', /may not evaluate submissions/.test(await msg('scoring').innerText()));
  await actAs('p103');
  await page.getByLabel('Submission name').fill('');
  await page.getByRole('button', { name: 'Evaluate submission' }).click();
  check('STORY-008 failure: input error refused with the reason', /submission name is required/.test(await msg('scoring').innerText()));
  for (const f of ['C', 'D', 'E']) { await page.getByRole('button', { name: `Load Firm ${f}` }).click(); await page.getByRole('button', { name: 'Evaluate submission' }).click(); }
  const t = await msg('scoring').innerText();
  const all = await page.locator('main').innerText();
  check('STORY-008 AC1: submissions scored with points and evidence, labelled as a rules-based AI stand-in', /100/.test(await tableText('Ranking')) && /rules-based stand-in for the AI model/.test(all));
  check('STORY-008 AC2: tie highlighted for manual resolution', /TIE: Firm D \(fictional\) and Firm E \(fictional\) each scored 63.75/.test(t) && ((await tableText('Ranking')).match(/TIE/g) || []).length === 2);
  await actAs('p101');
  await page.getByLabel('Rank first').selectOption({ label: 'Firm E (fictional)' });
  await page.getByLabel('Rationale').fill('Firm E keeps a shared disclosure deadline calendar.');
  await page.getByRole('button', { name: 'Resolve tie' }).click();
  check('STORY-008 AC2: a person resolves the tie, then ranks are given', /2\. Firm E \(fictional\), 3\. Firm D \(fictional\)/.test(await msg('scoring').innerText()));
  const log = await tableText('Scoring activity log');
  check('STORY-008 AC3: scoring logged with user details and timestamps', /Marcus Bell \(p103\)/.test(log) && /resolved the 63.75-point tie/.test(log) && /Dec \d+, 2026/.test(log));
  await page.getByRole('button', { name: 'Details for Firm D (fictional)' }).click();
  await shot('r2-STORY-008.png');
});

section('STORY-009', async ({ page, go, actAs, msg, tableText, shot }) => {
  await go('forecasting');
  await actAs('p108');
  await page.getByRole('button', { name: 'Run forecasting' }).click();
  check('STORY-009 failure: unauthorized forecasting refused', /may not run forecasting/.test(await msg('forecasting').innerText()));
  await actAs('p103');
  await page.getByLabel('Forecast as of').fill('2026-12-10');
  await page.getByLabel('Horizon (fiscal years)', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Run forecasting' }).click();
  const t = await msg('forecasting').innerText();
  const cards = await page.locator('.cards').first().innerText();
  check('STORY-009 AC1: projections reconciled, advisory, held for review', /4 debt\(s\) projected/.test(t) && (cards.match(/reconciles to the cent/g) || []).length === 4 && /\$66,775,441\.16/.test(cards));
  check('STORY-009 AC2: data gaps alerted', /missing interest rate/.test(t + cards));
  await actAs('p101');
  await page.getByRole('button', { name: 'Accept forecast for State Highway Fund Revenue Bonds, Series 2019' }).click();
  check('STORY-009: a second person accepts a forecast', /accepted by Elena Ruiz/.test(await msg('forecasting').innerText()));
  const log = await tableText('Forecasting log');
  check('STORY-009 AC3: forecasting logged with user actions and timestamps', /Marcus Bell \(p103\)/.test(log) && /run forecasting/.test(log) && /Dec \d+, 2026/.test(log));
  await shot('r2-STORY-009.png');
});

section('STORY-011', async ({ page, go, actAs, msg, tableText, shot }) => {
  await go('forecasting');
  await actAs('p108');
  await page.getByRole('button', { name: 'Generate forecasts and analyses' }).click();
  check('STORY-011 failure: unauthorized forecast access refused', /may not generate forecasts/.test(await msg('forecast-analysis').innerText()));
  await actAs('p103');
  await page.getByLabel('Analysis as of').fill('2026-12-10');
  await page.getByLabel('Analysis horizon (fiscal years)').fill('10');
  await page.getByLabel('Rate shock (basis points)').fill('100');
  await page.getByRole('button', { name: 'Generate forecasts and analyses' }).click();
  const t = await msg('forecast-analysis').innerText();
  const panel = await page.locator('section[aria-labelledby="fa-h"]').innerText();
  check('STORY-011 AC1: detailed analyses (peak, WAL, retired, interest, rate sensitivity, FY detail)', /\$236,208,790\.73/.test(panel) && /8\.76 years/.test(panel) && /29\.83% in 5 years/.test(panel) && /\$1,500,000\.00/.test(panel) && /\$220,267,125\.00/.test(panel) && /\$1,794\.08M/.test(panel));
  check('STORY-011 AC2: missing data flagged and excluded', /1 debt\(s\) flagged and left out of the totals/.test(t) && /Partial: the totals exclude 1 debt\(s\)/.test(panel));
  const log = await tableText('Forecast generation log');
  check('STORY-011 AC3: generation logged with user details and timestamps', /p103/.test(log) && /Marcus Bell/.test(log) && /finance analyst/.test(log) && /Dec \d+, 2026/.test(log));
  await shot('r2-STORY-011.png');
});

// Later sections are loaded from scripts/verify-r2-sections/*.cjs so each story adds its own file.
const extra = path.join(__dirname, 'verify-r2-sections');
if (fs.existsSync(extra)) for (const f of fs.readdirSync(extra).sort()) require(path.join(extra, f))({ section, check });

(async () => {
  await new Promise((r) => server.listen(8766, r));
  const BASE = 'http://localhost:8766';
  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && page.url().includes('/app/')) errors.push(`console: ${m.text()}`); });
  page.on('dialog', (d) => d.accept());
  const h = {
    page, BASE, check,
    msg: (screen) => page.locator(`#flash-${screen}`),
    go: async (s) => { await page.goto(`${BASE}/app/index.html#${s}`); await page.waitForSelector('main h1'); },
    actAs: async (id) => { await page.getByLabel('Acting as').selectOption(id); },
    tableText: (caption) => page.locator('table', { has: page.locator('caption', { hasText: caption }) }).first().innerText(),
    shot: (name) => page.screenshot({ path: path.join(SHOTS, name), fullPage: true }),
    reset: async () => { await page.getByRole('button', { name: 'Reset sample data' }).click(); await page.waitForSelector('main h1'); },
  };
  await page.goto(`${BASE}/app/index.html`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('main h1');
  for (const s of SECTIONS) if (want.has(s.id)) await s.fn(h);

  const screens = [...new Set([...want].map((s) => SCREEN_OF[s]).filter(Boolean)), 'debts', 'audit'];
  for (const [w, hgt] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width: w, height: hgt });
    for (const s of screens) {
      await h.go(s);
      const bad = await page.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push(`page scrolls sideways (${document.documentElement.scrollWidth}px)`);
        for (const el of document.querySelectorAll('body *')) {
          if (el.closest('.table-wrap') || ['OPTION', 'SELECT', 'SCRIPT', 'STYLE', 'INPUT', 'TEXTAREA'].includes(el.tagName)) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue;
          if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) out.push(`${el.tagName}.${el.className} ${el.scrollWidth}>${el.clientWidth}: ${el.textContent.slice(0, 40)}`);
        }
        return out.slice(0, 5);
      });
      check(`No overflow at ${w}x${hgt} on ${s}`, bad.length === 0, bad.join(' ; '));
    }
  }
  check('No page or console errors on the workspace pages', errors.length === 0, errors.slice(0, 5).join(' ; '));
  await browser.close();
  server.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); server.close(); process.exit(2); });
