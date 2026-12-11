// Breakable hyphens in Catalan pronominal forms, in the rendered page.
// Reads every visible text node (scripts, styles, code and form fields left out) and fails on "fer-ho",
// "donar-li", "endur-se'n"... written with the normal hyphen. Also fails if the font in use has no glyph for
// U+2011, because the browser then falls back to another font for that one character.
//   catalan-web-qa hyphens [--dir site | --url https://…] [--pages /,/contacte]
import { parseArgs, target, reporter, launch } from '../lib/cli.mjs';
import { PRONOMINAL, NBH } from '../lib/hyphens.mjs';

export async function run(args = parseArgs()) {
  const t = await target(args);
  const r = reporter();
  const browser = await launch();
  for (const path of args.pages) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(t.base + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const { hits, nbhFonts } = await page.evaluate(({ src, flags }) => {
      const re = new RegExp(src, flags);
      const hits = [];
      const nbhFonts = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => n.parentElement.closest('script, style, noscript, code, pre, textarea, template, [aria-hidden="true"]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
      });
      let n;
      while ((n = walker.nextNode())) {
        const text = n.data;
        for (const m of text.matchAll(re)) {
          const start = Math.max(0, m.index - 24);
          hits.push(`«${text.slice(start, m.index + m[0].length + 12).replace(/\s+/g, ' ').trim()}»`);
        }
        if (text.includes('‑')) nbhFonts.add(getComputedStyle(n.parentElement).fontFamily);
      }
      return { hits, nbhFonts: [...nbhFonts] };
    }, { src: PRONOMINAL.source, flags: PRONOMINAL.flags });
    r.check(!hits.length, `${path}: ${hits.length ? `${hits.length} breakable pronominal hyphen${hits.length > 1 ? 's' : ''} → ${hits.slice(0, 8).join(', ')}${hits.length > 8 ? ' …' : ''}` : 'no breakable pronominal hyphens'}`);
    // Every font stack that renders a U+2011 must have its own glyph for it.
    for (const family of nbhFonts) {
      const first = family.split(',')[0].trim();
      // If the font lacks the glyph, the width depends on the fallback: monospace and serif give different widths.
      const has = await page.evaluate(({ first, nbh }) => {
        const c = document.createElement('canvas').getContext('2d');
        c.font = `100px ${first}, monospace`; const a = c.measureText(nbh).width;
        c.font = `100px ${first}, serif`; const b = c.measureText(nbh).width;
        return Math.abs(a - b) < 0.01;
      }, { first, nbh: NBH });
      if (has === false) r.fail(`${path}: font ${first} has no U+2011 glyph; the browser falls back to another font for it`);
    }
    await page.close();
  }
  await browser.close();
  await t.close();
  return r.done();
}

if (import.meta.url === `file://${process.argv[1]}`) await run();
