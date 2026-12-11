#!/usr/bin/env node
// catalan-web-qa <check> [--dir site | --url https://…] [--pages /,/contacte]
// catalan-web-qa fix-hyphens <file.html …>
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from '../lib/cli.mjs';
import { fixHtml, findBreakable } from '../lib/hyphens.mjs';

const CHECKS = ['hyphens', 'overflow', 'keyboard', 'a11y', 'network'];
const [cmd, ...rest] = process.argv.slice(2);

const HELP = `catalan-web-qa · browser QA for Catalan-first websites

Usage
  catalan-web-qa <check> [--dir site | --url https://…] [--pages /,/contacte]
  catalan-web-qa all     [same options]
  catalan-web-qa fix-hyphens <file.html> [more files…]

Checks
  hyphens    breakable hyphens in Catalan pronominal forms (fer-ho, donar-li) and missing U+2011 glyphs
  overflow   anything past the screen edge at every width from 320 to 1920 px
  keyboard   every tab stop on screen with a visible focus, at 390 and 1440 px
  a11y       axe-core, WCAG 2.2 A and AA, at 390 and 1440 px
  network    failed or duplicate requests, cookies, third-party hosts, console messages

Each check exits 1 if anything fails.`;

if (!cmd || cmd === '-h' || cmd === '--help') { console.log(HELP); process.exit(0); }

if (cmd === 'fix-hyphens') {
  if (!rest.length) { console.error('fix-hyphens: give one or more .html files'); process.exit(2); }
  let total = 0;
  for (const f of rest) {
    const html = await readFile(f, 'utf8');
    const fixed = fixHtml(html);
    const n = findBreakable(html).length - findBreakable(fixed).length;
    if (fixed !== html) await writeFile(f, fixed);
    total += n;
    console.log(`${f}: ${n} pronominal form${n === 1 ? "" : "s"} fixed with U+2011`);
  }
  console.log(`\n${total} in total`);
  process.exit(0);
}

const list = cmd === 'all' ? CHECKS : [cmd];
if (list.some((c) => !CHECKS.includes(c))) { console.error(`unknown check: ${cmd}\n\n${HELP}`); process.exit(2); }
let failed = 0;
for (const c of list) {
  if (list.length > 1) console.log(`\n── ${c}`);
  const { run } = await import(`../checks/${c}.mjs`);
  failed += (await run(parseArgs(rest))) ? 1 : 0;
}
process.exit(failed ? 1 : 0);
