/**
 * Runtime smoke test for the Next.js app over the Chrome DevTools Protocol.
 *
 * Why not a DOM dump: `--virtual-time-budget` freezes the clock before React 19
 * finishes hydrating, so every `useEffect` (and therefore every backend call)
 * is skipped and the dump only shows the server-rendered shell. A detached
 * embedded browser fails the same way because Chrome renders nothing for a
 * hidden tab. This script launches a real headless Chrome with a debugging port
 * and waits in wall-clock time, so hydration and the data fan-out can finish.
 *
 * Usage: node _cdp.mjs <routeKey,routeKey> [waitMs]
 */

import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = 'c:\\Users\\sathv\\OneDrive\\Desktop\\Smart harvest\\web-app';
const PORT = 9333;
const PROFILE = join(ROOT, '.smoke-cdp-profile');
const SHOTS = join(ROOT, '.smoke-shots');

const ROUTES = {
  home: '/',
  dashboard: '/dashboard',
  fieldmap: '/field-map',
  disease: '/disease',
  sensors: '/sensors',
  weather: '/weather',
  recs: '/recommendations',
  alerts: '/alerts',
  digest: '/digest',
  settings: '/settings',
};

const keys = (process.argv[2] || 'home,settings').split(',').map((k) => k.trim());
const WAIT = Number(process.argv[3] || 12000);
/* Dev and prod servers are separate so a dev-only failure can be told apart
 * from a real defect in the app. */
const BASE = process.env.APP_BASE || 'http://127.0.0.1:5500';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-crash-events',
  '--disable-breakpad',
  '--no-first-run',
  '--disable-features=Translate',
  /* A headless tab is treated as occluded, and Chrome then freezes the timers
   * React's scheduler needs to hydrate. These flags keep it running. */
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  `--user-data-dir=${PROFILE}`,
  `--remote-debugging-port=${PORT}`,
  '--window-size=1440,900',
  'about:blank',
], { stdio: 'ignore' });

async function waitForDebugger() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return await res.json();
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  throw new Error('Chrome devtools endpoint never came up');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.onopen = () => resolve(ws);
    ws.onerror = (e) => reject(e);
  });
}

function makeClient(ws) {
  let seq = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener('message', (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(JSON.stringify(data.error)));
      else resolve(data.result);
    } else if (data.method) {
      events.push(data);
    }
  });
  return {
    events,
    send(method, params = {}) {
      const id = ++seq;
      ws.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    },
  };
}

const PROBE = `(() => {
  const text = document.body.innerText || '';
  const pick = (re) => { const m = text.match(re); return m ? m[0] : null; };
  return {
    theme: document.documentElement.dataset.theme || null,
    /* Did the Next/React runtime bootstrap at all, and did hydration commit? */
    readyState: document.readyState,
    nextRuntime: typeof window.next !== 'undefined',
    reactRoots: document.querySelectorAll('[data-reactroot]').length,
    domScripts: document.querySelectorAll('script').length,
    lsKeys: Object.keys(localStorage).sort(),
    selectedFarm: localStorage.getItem('smartHarvestSelectedFarmId'),
    fieldsRegisteredCell: pick(/Fields registered\\s*\\n?\\s*[^\\n]*/),
    farmNameShown: /Mandya Field #1/.test(text),
    reachPill: pick(/BACKEND (REACHABLE|UNREACHABLE)/),
    satLinkPill: pick(/LIVE SAT-LINK[^\\n]*/i),
    weatherPill: pick(/-?\\d+\\.?\\d*\\s*°\\s*C[^\\n]*/),
    skeletons: document.querySelectorAll('.skeleton, [class*="animate-pulse"]').length,
    errorNotes: document.querySelectorAll('[class*="error"], [data-tone="bad"]').length,
    canvasCount: document.querySelectorAll('canvas').length,
    mapTiles: document.querySelectorAll('.leaflet-tile-loaded').length,
    textLen: text.length,
    heading: (document.querySelector('h1') || {}).innerText || null,
    errorText: (() => { const pre = document.querySelector('pre, [class*="error"]'); return pre ? (pre.innerText || '').slice(0, 400) : null; })(),
    excerpt: text.replace(/\\s+/g, ' ').slice(0, 700),
  };
})()`;

await waitForDebugger();
console.log('chrome up on', PORT);

const report = [];

/* One tab, reused. A fresh background tab per route gets frozen by Chrome, which
 * stalls its in-flight fetches and looks exactly like a data bug. */
const target = await (
  await fetch(`http://127.0.0.1:${PORT}/json/new?url=${encodeURIComponent('about:blank')}&type=page`, { method: 'PUT' })
).json();
const ws = await connect(target.webSocketDebuggerUrl);
const cdp = makeClient(ws);

await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
await cdp.send('Network.enable');
await cdp.send('Log.enable');
await cdp.send('Console.enable').catch(() => {});
await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {});

for (const key of keys) {
  const path = ROUTES[key];
  if (!path) { console.log(`unknown key ${key}`); continue }
  cdp.events.length = 0;
  await cdp.send('Page.navigate', { url: `${BASE}${path}` });

  await sleep(WAIT);

  const evaluated = await cdp.send('Runtime.evaluate', {
    expression: PROBE,
    returnByValue: true,
  });

  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const file = join(SHOTS, `${key}.png`);
  writeFileSync(file, Buffer.from(shot.data, 'base64'));

  const consoleMsgs = cdp.events
    .filter((e) => e.method === 'Log.entryAdded' || e.method === 'Runtime.consoleAPICalled' || e.method === 'Runtime.exceptionThrown')
    .map((e) => {
      const p = e.params || {};
      if (e.method === 'Log.entryAdded') {
        const en = p.entry || {};
        return `${en.level}:${(en.text || '').slice(0, 180)}`;
      }
      if (e.method === 'Runtime.exceptionThrown') {
        const d = p.exceptionDetails || {};
        return `exception:${(d.exception?.description || d.text || '').slice(0, 500)}`;
      }
      const args = (p.args || []).map((a) => String(a.value ?? a.description ?? a.type)).join(' ');
      return `${p.type}:${args.slice(0, 180)}`;
    })
    .filter((s) => !/^log:/.test(s));

  const failedReqs = cdp.events
    .filter((e) => e.method === 'Network.loadingFailed')
    .map((e) => `${(e.params.errorText || '').slice(0, 60)}`);

  const apiCalls = cdp.events
    .filter((e) => e.method === 'Network.requestWillBeSent')
    .map((e) => e.params.request.url)
    .filter((u) => u.includes(':8000'));

  report.push({
    key,
    ...evaluated.result.value,
    screenshot: file,
    apiCalls: [...new Set(apiCalls.map((u) => u.replace('http://127.0.0.1:8000', '')))],
    consoleIssues: [...new Set(consoleMsgs)].slice(0, 12),
    failedRequests: [...new Set(failedReqs)],
  });
}

ws.close();
console.log(JSON.stringify(report, null, 2));
chrome.kill();
process.exit(0);
