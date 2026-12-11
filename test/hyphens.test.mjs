import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findBreakable, fixText, fixHtml, NBH } from '../lib/hyphens.mjs';

test('finds pronominal forms', () => {
  for (const s of ['fer-ho', 'donar-li', 'porta-te-la', "endur-se'n", 'endur-se’n', 'digues-nos-ho', 'mira-us', 'deixa-les', 'treure-hi', 'Fes-ho']) {
    assert.equal(findBreakable(s).length, 1, s);
  }
});

test('leaves compounds and names alone', () => {
  for (const s of ['Vall-llosera', 'Sant Hipòlit de Voltregà', 'e-mail', 'Wi-Fi', 'nord-americà', 'Castellarnau-Puig', 'post-operatori', 'mig-dia']) {
    assert.equal(findBreakable(s).length, 0, s);
  }
});

test('fixText swaps only the hyphens in the pronominal run', () => {
  assert.equal(fixText("Vine a provar-ho i endur-te'n un"), `Vine a provar${NBH}ho i endur${NBH}te'n un`);
  assert.equal(fixText('digues-nos-ho'), `digues${NBH}nos${NBH}ho`);
  assert.equal(fixText('Vall-llosera'), 'Vall-llosera');
});

test('fixHtml leaves attributes, scripts and styles alone', () => {
  const html = '<a href="/fer-ho" title="fer-ho">fer-ho</a><script>const x = "fer-ho";</script><style>.fer-ho{}</style><p>dona-li</p>';
  assert.equal(fixHtml(html), `<a href="/fer-ho" title="fer-ho">fer${NBH}ho</a><script>const x = "fer-ho";</script><style>.fer-ho{}</style><p>dona${NBH}li</p>`);
});
