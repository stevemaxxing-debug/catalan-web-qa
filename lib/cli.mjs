// Shared CLI handling for every check.
//   --dir <folder>      serve a static folder locally (default: ./site, or ./ if there is no site/)
//   --url <base>        check a running site instead (http://localhost:3000, https://example.cat)
//   --pages /,/contacte comma-separated paths (default: /)
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { serve } from './serve.mjs';

export function parseArgs(argv = process.argv.slice(2)) {
  const out = { dir: null, url: null, pages: ['/'], rest: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dir') out.dir = argv[++i];
    else if (a === '--url') out.url = argv[++i];
    else if (a === '--pages') out.pages = argv[++i].split(',').map((p) => p.trim()).filter(Boolean);
    else if (a === '-h' || a === '--help') out.help = true;
    else out.rest.push(a);
  }
  return out;
}

export async function target(args) {
  if (args.url) return { base: args.url.replace(/\/$/, ''), close: async () => {} };
  const dir = resolve(args.dir || (existsSync('site') ? 'site' : '.'));
  if (!existsSync(dir)) throw new Error(`folder not found: ${dir}`);
  return serve(0, dir);
}

export function reporter() {
  let failures = 0;
  return {
    check(cond, msg) { if (!cond) failures++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); },
    fail(msg) { failures++; console.log(`FAIL ${msg}`); },
    ok(msg) { console.log(`ok   ${msg}`); },
    done() { console.log(`\n${failures} failure${failures === 1 ? '' : 's'}`); process.exitCode = failures ? 1 : 0; return failures; },
  };
}

// Chromium from Playwright, or any Chrome given in CHROME_PATH (useful in CI or behind a proxy).
export async function launch() {
  const { chromium } = await import('playwright');
  return chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
}
