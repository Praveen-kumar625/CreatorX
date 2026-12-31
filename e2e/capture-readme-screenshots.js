/* Author: Praveen Kumar Jayswal */
/**
 * Recapture the README screenshots in assets/readme/ from the real built
 * SPA + a throwaway seeded server (same isolation contract as the e2e
 * suite — see e2e/env.js; demo data only, every provider key blanked).
 *
 *   npm run build            # client/dist must exist
 *   npm run screenshots:readme
 *
 * Browser: Playwright's Chromium by default; set
 * PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to use a system/sandboxed Chromium.
 *
 * Requests are bridged through Node (page.route -> fetch -> fulfill)
 * instead of letting the browser talk to localhost directly. The rendered
 * app and API responses are the real server's either way; the bridge only
 * matters on machines where the browser is network-isolated from
 * localhost (sandboxed Chromium), where a direct goto is refused.
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

process.env.E2E_PORT = process.env.E2E_PORT || '18081';
const { ADMIN, BASE_URL, REPO_ROOT, resetDatabaseFile, serverEnv: e2eServerEnv } = require('./env');

// The e2e contract pins ALLOW_PUBLIC_REGISTRATION=false (invite-only);
// README shots should show the create-account-first public surface.
const serverEnv = (extra = {}) => e2eServerEnv({ ALLOW_PUBLIC_REGISTRATION: 'true', ...extra });

const OUT_DIR = path.join(REPO_ROOT, 'assets', 'readme');

function run(cmd, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: REPO_ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { out += d; });
    child.on('error', reject);
    child.on('close', code => (code === 0 ? resolve(out) : reject(new Error(`${args.join(' ')} exited ${code}:\n${out}`))));
  });
}

async function waitForHealthz() {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${BASE_URL}/healthz`);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`server did not answer ${BASE_URL}/healthz`);
}

async function loginCookie() {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN.email, password: ADMIN.password }),
  });
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const pair = setCookies.map(c => c.split(';')[0]).find(c => c.startsWith('creatorx_session='));
  if (!res.ok || !pair) throw new Error(`demo admin login failed (${res.status})`);
  const i = pair.indexOf('=');
  return { name: pair.slice(0, i), value: pair.slice(i + 1), domain: new URL(BASE_URL).hostname, path: '/' };
}

// Fulfil every browser request from the real local server, via Node.
async function bridge(page, cookie) {
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (!['http:', 'https:'].includes(url.protocol)) return route.continue();
    try {
      const headers = { ...req.headers() };
      delete headers.host;
      if (cookie) headers.cookie = `${cookie.name}=${cookie.value}`;
      const res = await fetch(`${BASE_URL}${url.pathname}${url.search}`, {
        method: req.method(),
        headers,
        body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData() || undefined,
        redirect: 'manual',
      });
      const body = Buffer.from(await res.arrayBuffer());
      const resHeaders = {};
      res.headers.forEach((v, k) => {
        if (!['content-length', 'content-encoding', 'transfer-encoding', 'set-cookie'].includes(k)) resHeaders[k] = v;
      });
      await route.fulfill({ status: res.status, headers: resHeaders, body });
    } catch {
      await route.fulfill({ status: 502, body: 'screenshot bridge: upstream failed' });
    }
  });
}

async function shoot(browser, { file, urlPath, viewport, cookie, waitText }) {
  const context = await browser.newContext({ viewport, locale: 'en-US' });
  if (cookie) await context.addCookies([cookie]);
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem('CreatorX_onboarding_done_v1', '1');
    localStorage.setItem('CreatorX_lang', 'en');
  });
  await bridge(page, cookie);
  await page.goto(`${BASE_URL}${urlPath}`, { waitUntil: 'load', timeout: 30_000 });
  if (waitText) await page.getByText(waitText, { exact: false }).first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1200); // let charts/animations settle
  const out = path.join(OUT_DIR, file);
  await page.screenshot({ path: out });
  console.log(`wrote ${path.relative(REPO_ROOT, out)} (${fs.statSync(out).size} bytes)`);
  await context.close();
}

async function main() {
  const distIndex = path.join(REPO_ROOT, 'client', 'dist', 'index.html');
  if (!fs.existsSync(distIndex)) throw new Error('client/dist is missing — run: npm run build');

  resetDatabaseFile();
  const server = spawn(process.execPath, ['server/index.js'], {
    cwd: REPO_ROOT, env: serverEnv(), stdio: ['ignore', 'pipe', 'pipe'],
  });
  let serverLog = '';
  server.stdout.on('data', d => { serverLog += d; });
  server.stderr.on('data', d => { serverLog += d; });

  try {
    await waitForHealthz();
    await run(process.execPath, ['server/seed-demo.js'], serverEnv());
    const cookie = await loginCookie();

    const { chromium } = require('playwright-core');
    const browser = await chromium.launch({
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
        : {}),
    });
    try {
      const desktop = { width: 1440, height: 1000 };
      await shoot(browser, { file: 'landing.png', urlPath: '/', viewport: desktop, waitText: 'Your content' });
      await shoot(browser, { file: 'pipeline.png', urlPath: '/#/pipeline', viewport: desktop, cookie, waitText: 'Pipeline' });
      await shoot(browser, { file: 'campaigns.png', urlPath: '/#/campaigns', viewport: desktop, cookie, waitText: 'Campaigns' });
      await shoot(browser, { file: 'login-mobile.png', urlPath: '/#/login', viewport: { width: 375, height: 900 }, waitText: 'Sign In' });
    } finally {
      await browser.close();
    }
  } catch (err) {
    console.error(serverLog.slice(-2000));
    throw err;
  } finally {
    server.kill();
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
