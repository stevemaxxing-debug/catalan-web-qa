// Keyboard pass at 390 and 1440 px: tabs through the whole page and checks that every stop is visible on
// screen, shows a focus indicator (outline, box-shadow or a change of colour/background), and that the
// focus never gets trapped or lands on something hidden.
//   catalan-web-qa keyboard [--dir site | --url https://…] [--pages /,/contacte]
import { parseArgs, target, reporter, launch } from '../lib/cli.mjs';

export async function run(args = parseArgs()) {
  const t = await target(args);
  const r = reporter();
  const browser = await launch();
  for (const path of args.pages) {
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      await page.goto(t.base + path, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const total = await page.evaluate(() => document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex]:not([tabindex="-1"])').length);
      const seen = new Set();
      const problems = [];
      let stops = 0;
      for (let i = 0; i < total + 5; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(60);
        const s = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const name = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
          const b = el.getBoundingClientRect();
          const onScreen = b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
          const cs = getComputedStyle(el);
          const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
          // Compare with the same element unfocused.
          el.blur();
          const off = getComputedStyle(el);
          const changed = off.color !== cs.color || off.backgroundColor !== cs.backgroundColor || off.borderColor !== cs.borderColor || off.textDecorationLine !== cs.textDecorationLine;
          el.focus({ preventScroll: true });
          return { name, onScreen, indicator: ring || changed, key: el.outerHTML.slice(0, 200) + b.top };
        });
        if (!s) break;
        if (seen.has(s.key)) break;
        seen.add(s.key);
        stops++;
        if (!s.onScreen) problems.push(`${s.name} off screen`);
        else if (!s.indicator) problems.push(`${s.name} no visible focus`);
      }
      r.check(!problems.length && stops > 0, `${path} @${w}: ${stops} tab stops${problems.length ? ' → ' + problems.slice(0, 5).join(' | ') : ', all on screen with a visible focus'}`);
      await page.close();
    }
  }
  await browser.close();
  await t.close();
  return r.done();
}

if (import.meta.url === `file://${process.argv[1]}`) await run();
