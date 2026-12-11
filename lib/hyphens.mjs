// Catalan pronominal forms joined with a hyphen (fer-ho, donar-li, endur-se'n, porta-te-la) must never break
// at the end of a line: "fer-" on one line and "ho" on the next reads as a mistake. The fix is the
// non-breaking hyphen U+2011 in visible text. URLs, attributes and scripts keep the normal hyphen.
export const NBH = '‑';

// Weak pronouns that follow the verb with a hyphen, longest first so "-los" wins over "-lo".
const PRONOUNS = ['nos', 'vos', 'los', 'les', 'ho', 'hi', 'la', 'li', 'lo', 'me', 'te', 'se', 'ne', 'us'];
const APOS = "['’]";
// A letter run, then one or more "-pronoun" pieces, optionally ending in an apostrophe clitic ('n, 'l, 'ls, 'm, 't, 's).
const PIECE = `-(?:${PRONOUNS.join('|')})(?![\\p{L}\\p{M}])`;
export const PRONOMINAL = new RegExp(`(?<=[\\p{L}\\p{M}])(?:${PIECE})+(?:${APOS}(?:ls|ns|n|l|m|t|s))?`, 'gu');

// Returns every pronominal hyphen run in a string: [{ match, index }].
export function findBreakable(text) {
  const out = [];
  for (const m of text.matchAll(PRONOMINAL)) out.push({ match: m[0], index: m.index });
  return out;
}

// Replaces the breakable hyphens in pronominal forms with U+2011.
export function fixText(text) {
  return text.replace(PRONOMINAL, (m) => m.replace(/-/g, NBH));
}

// Fixes an HTML string: only text between tags, never inside <script>, <style>, <code>, <pre>, <textarea>,
// comments or attributes.
export function fixHtml(html) {
  const SKIP = /^<(script|style|code|pre|textarea)\b/i;
  let out = '';
  let i = 0;
  let skipping = null;
  const re = /<!--[\s\S]*?-->|<[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const text = html.slice(i, m.index);
    out += skipping ? text : fixText(text);
    const tag = m[0];
    if (skipping && new RegExp(`^</${skipping}\\b`, 'i').test(tag)) skipping = null;
    else if (!skipping) { const s = tag.match(SKIP); if (s) skipping = s[1].toLowerCase(); }
    out += tag;
    i = m.index + tag.length;
  }
  out += skipping ? html.slice(i) : fixText(html.slice(i));
  return out;
}
