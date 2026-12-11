// Horizontal overflow sweep, every 4 px from 320 to 1920.
// Checks every visible element's box against the viewport, not only scrollWidth, because a page with
// overflow-x: clip on html or body hides the overflow instead of letting it scroll.
//   catalan-web-qa overflow [--dir site | --url https://…] [--pages /,/contacte] [--step 4]
import { parseArgs, target, reporter, launch } from '../lib/cli.mjs';

export async function run(args = parseArgs()) {
  const stepIdx = args.rest.indexOf('--step');
  const step = stepIdx >= 0 ? Number(args.rest[stepIdx + 1]) || 4 : 4;
  const t = await target(args);
  const r = reporter();
  const browser = await launch();
  for (const path of args.pages) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 900 } });
    await page.goto(t.base + path, { waitUntil: 'load' });
    await page.waitForTimeout(1500); // let entrances settle
    const bad = new Map();
    for (let w = 320; w <= 1920; w += step) {
      await page.setViewportSize({ width: w, height: w < 768 ? 800 : 900 });
      const hits = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = [];
        for (const el of document.body.querySelectorAll('*')) {
          if (el.closest('svg defs, .visually-hidden, .sr-only, [aria-hidden="true"]')) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed' && cs.opacity === '0') continue;
          const b = el.getBoundingClientRect();
          if (!b.width || !b.height) continue;
          // Inside a box that clips its content, only the clipping box itself counts.
          let clipped = false;
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            const o = getComputedStyle(p).overflowX;
            if (o === 'hidden' || o === 'clip' || o === 'auto' || o === 'scroll') { clipped = true; break; }
          }
          if (clipped) continue;
          if (b.right > vw + 0.5 || b.left < -0.5) {
            const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
            out.push(`${el.tagName.toLowerCase()}${cls} [${Math.round(b.left)}, ${Math.round(b.right)}]`);
          }
        }
        return out.slice(0, 3);
      });
      if (hits.length) bad.set(w, hits.join(' '));
    }
    if (bad.size) {
      const ws = [...bad.keys()];
      r.fail(`${path}: ${bad.size} widths overflow (${ws[0]}–${ws[ws.length - 1]} px): ${[...bad.entries()].slice(0, 3).map(([w, h]) => `${w}px ${h}`).join(' | ')}`);
    } else r.ok(`${path}: nothing past the edge at any width 320–1920 (every ${step} px)`);
    await page.close();
  }
  await browser.close();
  await t.close();
  return r.done();
}

if (import.meta.url === `file://${process.argv[1]}`) await run();
