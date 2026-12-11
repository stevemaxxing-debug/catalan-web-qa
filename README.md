# catalan-web-qa

Proves de navegador per a webs fetes primer en català. Les fem servir a [ELEVA](https://eleva.cat) abans de publicar cada web d'un client.

*[English below](#english)*

## Per què

Les eines de QA genèriques no veuen un error que en català surt a tot arreu: **les formes pronominals es parteixen al final de la línia**. Llegir «fer-» en una línia i «ho» a la següent fa l'efecte d'una errada. La solució és el guionet que no es parteix (U+2011) al text visible, i que la lletra que fas servir tingui aquest glif. Si no el té, el navegador fa servir una altra lletra només per a aquell caràcter.

Al costat d'aquesta prova hi ha les que fem servir per a cada web que entreguem: que res surti de la pantalla de 320 a 1920 px, focus visible amb el teclat, WCAG 2.2 AA i una xarxa neta.

## Instal·lació

```bash
npm install --save-dev github:stevemaxxing-debug/catalan-web-qa
npx playwright install chromium
```

Cal Node 20 o posterior.

## Ús

```bash
npx catalan-web-qa all --dir site                       # serveix site/ en local i hi passa totes les proves
npx catalan-web-qa hyphens --url https://exemple.cat --pages /,/contacte
npx catalan-web-qa fix-hyphens site/*.html              # corregeix les formes pronominals amb U+2011
```

| Prova | Què comprova |
|---|---|
| `hyphens` | Formes pronominals amb el guionet normal (fer-ho, donar-li, endur-se'n, digues-nos-ho) i lletres sense glif U+2011 |
| `overflow` | Cap element passa de la vora de la pantalla, de 4 en 4 px entre 320 i 1920 px (també amb `overflow-x: clip`) |
| `keyboard` | Totes les parades del tabulador surten a la pantalla i tenen un focus visible, a 390 i a 1440 px |
| `a11y` | axe-core amb les regles A i AA de WCAG 2.0, 2.1 i 2.2, a 390 i a 1440 px |
| `network` | Peticions fallides o duplicades, galetes, dominis de tercers i missatges de consola |

Si alguna cosa falla, cada prova surt amb el codi 1. Això vol dir que la pots posar a CI tal com està.

`fix-hyphens` només canvia el text que hi ha entre etiquetes. Els atributs, els `href`, i els blocs `<script>`, `<style>`, `<code>`, `<pre>` i `<textarea>` no es toquen, i les URL i els missatges de WhatsApp mantenen el guionet normal.

Per fer servir un Chrome que ja tens instal·lat: `CHROME_PATH=/usr/bin/google-chrome npx catalan-web-qa all`.

## Exemple

```bash
npm run example        # example/good: tot ok
npm run example:bad    # example/bad: falla cada prova, per veure què detecta
npm test               # proves unitàries de la detecció de guionets
```

## Llicència

MIT. Fet per [ELEVA](https://eleva.cat), Catalunya.

---

## English

Browser QA checks for Catalan-first websites. We run them at [ELEVA](https://eleva.cat) before every client site goes live.

**Why.** Generic QA tools miss one Catalan problem that turns up everywhere: hyphenated pronominal forms (*fer-ho*, *donar-li*, *endur-se'n*) breaking at the end of a line. The fix is a non-breaking hyphen (U+2011) in visible text, plus a font that actually has that glyph. `hyphens` finds both problems in the rendered page. `fix-hyphens` rewrites your HTML safely: it changes text only, never attributes, URLs or scripts.

The other checks are the ones we run on every site we ship: `overflow` (every 4 px from 320 to 1920 px, still catches overflow under `overflow-x: clip`), `keyboard` (every tab stop on screen with visible focus), `a11y` (axe-core, WCAG 2.2 A/AA) and `network` (failed or duplicate requests, cookies, third-party hosts, console noise). Each check exits 1 on failure, so it can go straight into CI.

```bash
npx catalan-web-qa all --dir site
npx catalan-web-qa all --url https://example.cat --pages /,/contact
```

Node 20+. MIT licensed.
