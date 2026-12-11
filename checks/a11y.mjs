// axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules, at 390 and 1440 px. Fails on any violation.
//   catalan-web-qa a11y [--dir site | --url https://…] [--pages /,/contacte]
import { AxeBuilder } from '@axe-core/playwright';
import { parseArgs, target, reporter, launch } from '../lib/cli.mjs';

export async function run(args = parseArgs()) {
  const t = await target(args);
  const r = reporter();
  const browser = await launch();
  for (const path of args.pages) {
    for (const w of [390, 1440]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 } });
      const page = await ctx.newPage();
      await page.goto(t.base + path, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const v = res.violations;
      r.check(!v.length, `${path} @${w}: ${v.length ? v.map((x) => `${x.id} (${x.impact}, ${x.nodes.length}×: ${x.nodes[0].target.join(' ')})`).join(' | ') : 'WCAG 2.2 AA, 0 violations'}`);
      await ctx.close();
    }
  }
  await browser.close();
  await t.close();
  return r.done();
}

if (import.meta.url === `file://${process.argv[1]}`) await run();
