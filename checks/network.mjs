// Loads each page on a phone (390 px, 3x) and a desktop (1440 px), scrolls to the end and back, waits for late
// warnings, then reports failed requests, duplicate requests, third-party hosts, cookies and console messages.
//   catalan-web-qa network [--dir site | --url https://…] [--pages /,/contacte]
import { parseArgs, target, reporter, launch } from '../lib/cli.mjs';

export async function run(args = parseArgs()) {
  const t = await target(args);
  const r = reporter();
  const origin = new URL(t.base).origin;
  const browser = await launch();
  for (const path of args.pages) {
    for (const [w, h, dpr] of [[390, 844, 3], [1440, 900, 1]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const page = await ctx.newPage();
      const msgs = [];
      const reqs = new Map();
      const thirdParty = new Set();
      page.on('console', (m) => { if (m.type() !== 'debug') msgs.push(`${m.type()}: ${m.text()}`); });
      page.on('pageerror', (e) => msgs.push(`pageerror: ${e.message}`));
      page.on('request', (q) => { const u = new URL(q.url()); if (/^https?:/.test(u.protocol) && u.origin !== origin) thirdParty.add(u.host); });
      page.on('requestfinished', async (q) => {
        const res = await q.response();
        const prev = reqs.get(q.url()) || { n: 0, status: 0 };
        reqs.set(q.url(), { n: prev.n + 1, status: res ? res.status() : 0 });
      });
      page.on('requestfailed', (q) => msgs.push(`requestfailed: ${q.url()} ${q.failure()?.errorText}`));
      const res = await page.goto(t.base + path, { waitUntil: 'load' });
      if (!res || res.status() !== 200) msgs.push(`status ${res && res.status()}`);
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); }
        scrollTo(0, 0);
      });
      await page.waitForTimeout(3500); // unused-preload warnings arrive about 3 s after load
      const cookies = await ctx.cookies();
      const tag = `${path} @${w}`;
      const dupes = [...reqs].filter(([, v]) => v.n > 1).map(([k, v]) => `${k.replace(origin, '')} ×${v.n}`);
      const failed = [...reqs].filter(([, v]) => v.status >= 400).map(([k, v]) => `${k.replace(origin, '')} ${v.status}`);
      const problems = [['duplicate', dupes], ['failed', failed], ['console', msgs], ['cookies', cookies.map((c) => `${c.name} (${c.domain})`)]].filter(([, a]) => a.length);
      if (problems.length) r.fail(`${tag}: ${problems.map(([k, a]) => `${k}: ${a.slice(0, 4).join(' | ')}`).join(' · ')}`);
      else r.ok(`${tag}: ${reqs.size} requests, no failures, duplicates, cookies or console messages`);
      if (thirdParty.size) console.log(`     third-party hosts: ${[...thirdParty].join(', ')}`);
      await ctx.close();
    }
  }
  await browser.close();
  await t.close();
  return r.done();
}

if (import.meta.url === `file://${process.argv[1]}`) await run();
