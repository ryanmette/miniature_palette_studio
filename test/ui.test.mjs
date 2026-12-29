import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { livePalette, roleSlots, shelfEmpty, shelfGrid, matchChip, equivGroup, holdControls, holdNote, potRows, segmented, hero, pickTile, pickRow, pickUseRow, pickGroup, menuTitle, popChips, matchNote, planControls } from '../src/js/ui.js';

const vm = [
  { id: 'p0', kind: 'base', deg: 0, hex: '#9A1115', match: null },
  { id: 'p1', kind: 'partner', deg: 180, hex: '#11979A', match: null },
  { id: 'x0', kind: 'free', deg: null, hex: '#445566', match: null },
  { id: 'metal', kind: 'metal', hex: '#C8A13A', match: null },
];

test('livePalette tags every column with its ideal hex (data-hex), linkable both ways', () => {
  const html = livePalette(vm);
  for (const hex of ['#9A1115', '#11979A', '#445566', '#C8A13A']) assert.match(html, new RegExp(`data-hex="${hex}"`));
});

test('livePalette labels columns by role when a roleByHex map is supplied (unified with the Plan)', () => {
  const roleByHex = { '#9A1115': 'Primary', '#11979A': 'Accent', '#C8A13A': 'Metal' };
  const html = livePalette(vm, roleByHex);
  assert.match(html, /class="lctag">Primary</);   // base column reads as its role, not "Base"
  assert.match(html, /class="lctag">Accent</);
  assert.match(html, /class="lctag">Metal</);
  assert.match(html, /class="lctag">Extra</);     // free/extra colour keeps its node tag
});

test('livePalette Metal column is display-only (no edit/lock/add controls)', () => {
  const html = livePalette(vm, { '#C8A13A': 'Metal' });
  // the metal column carries the display class and no per-swatch action buttons
  assert.match(html, /class="lcol display"/);
  const metalCol = html.slice(html.indexOf('data-hex="#C8A13A"'));
  assert.doesNotMatch(metalCol.slice(0, metalCol.indexOf('</div>')), /data-edit|data-lock|data-setbase/);
});

test('livePalette shows the target on top and the pot in a band under it (no fill toggle)', () => {
  const paint = { id: 'citadel-x', name: 'Mephiston Red', brand: 'Citadel', line: 'Base', hex: '#9A1115', type: 'base' };
  const m = { paint, deltaE: 1.2, quality: { tier: 'excellent', label: 'Excellent' } };
  const html = livePalette([{ id: 'p0', kind: 'base', deg: 0, hex: '#A01010', match: m }], { '#A01010': 'Primary' });
  assert.match(html, /class="lctop" style="background-color:#A01010/, 'the colour block is the target');
  assert.match(html, /class="lcpot[^"]*" style="background-color:#9A1115/, 'the band is the pot');
  const none = livePalette([{ id: 'p0', kind: 'base', deg: 0, hex: '#A01010', match: null }]);
  assert.match(none, /class="lcpot none"/, 'no close pot still keeps the band, so columns line up');
  // the pot's name is the way to Paint details (item 7); a column with no pot has no such button
  assert.match(html, /class="lcname"><button type="button" class="pslink" data-psid="citadel-x" title="Paint details">Mephiston Red<\/button>/);
  assert.doesNotMatch(none, /data-psid/);
});

test('Paint details: a store swap and a paint of the Map\'s tone open it from their names (item 7)', async () => {
  const { rackRow, mapDetail } = await import('../src/js/ui.js');
  const k = (key, v = {}) => key + (Object.keys(v).length ? '(' + Object.values(v).join(',') + ')' : '');
  const a = { id: 'a-red', brand: 'Citadel', line: 'Base', name: 'Mephiston Red', hex: '#960C09', type: 'base' };
  const b = { id: 'b-red', brand: 'Vallejo', line: 'Model Color', name: 'Carmine Red', hex: '#97211F', type: 'base' };
  const row = rackRow({ paint: a, countable: true, owned: false, qty: 1, canSwap: true,
    swaps: { list: [{ paint: b, deltaE: 4.2, quality: { label: 'Fair', tier: 'warning' } }] } }, k);
  assert.match(row, /class="rksname"><button type="button" class="pslink" data-psid="b-red"[^>]*>Carmine Red</, 'the swap');
  assert.match(row, /data-rkuse="b-red" data-for="a-red"/, 'Use is still its own button');
  // a plain name that is the whole display name needs no aria-label
  assert.doesNotMatch(row, /data-psid="a-red"[^>]*aria-label/);
  const cells = Array.from({ length: 19 }, () => Array.from({ length: 5 }, () => ({ owned: [], want: [] })));
  cells[0][2] = { owned: [a], want: [] };
  const md = mapDetail({ cells }, 0, 2, [{ paint: b, deltaE: 3.1, quality: { label: 'Good', tier: 'success' } }], k);
  assert.match(md, /class="mdname"><button type="button" class="pslink" data-psid="a-red"/, 'a paint the tone holds');
  assert.match(md, /class="mdname"><button type="button" class="pslink" data-psid="b-red"/, 'a pot that fills it');
  assert.match(md, /data-mapadd="b-red"/, 'Add is still its own button');
});

test('livePalette marks a lock with a badge, never with a ring on the column', () => {
  const html = livePalette([{ id: 'x0', kind: 'free', deg: null, hex: '#445566', match: null, locked: true }]);
  assert.match(html, /class="lclock"/);
  assert.doesNotMatch(html, /class="lcol[^"]*locked/);
  assert.match(html, /data-edit="x:0"[^>]*aria-label="Choose a paint for Extra"/, 'the pencil chooses a paint');
});

test('roleSlots tags each role card with data-hex for the colour link', () => {
  const scheme = { roles: [
    { role: 'Primary', weight: '~60%', idealHex: '#9A1115', match: null, shared: false, ladders: [] },
    { role: 'Metal', weight: 'spot', idealHex: '#C8A13A', match: null, shared: false, ladders: [] },
  ] };
  const html = roleSlots(scheme, () => 'none');
  assert.match(html, /class="slot" data-hex="#9A1115"/);
  assert.match(html, /class="slot" data-hex="#C8A13A"/);
});

test('hero: a colour that is not a paint says so, and shows its hex one time (UX review F19)', () => {
  const html = hero({ hex: '#711A1A', name: 'Custom #711A1A', custom: true }, false, () => 'none', 'main');
  assert.match(html, /<h2 class="heroname">Custom colour<\/h2>/);
  assert.match(html, /<span class="herometa">not a paint<\/span>/);
  assert.doesNotMatch(html, /typed hex/);
  // the hex is the copy button's text and nothing else: the name does not repeat it
  assert.equal((html.match(/>#711A1A</g) || []).length, 1);
  // a paint keeps its own name
  assert.match(hero({ id: 'x', hex: '#9A1115', name: 'Mephiston Red', brand: 'A', line: 'Base', type: 'base' }, false), /<h2 class="heroname">Mephiston Red<\/h2>/);
});

test('brandOptions: the label has the name painters still say; the value is the brand (UX review F20)', async () => {
  const { brandOptions } = await import('../src/js/ui.js');
  const html = brandOptions(['Vallejo', 'Warhammer Colour']);
  assert.match(html, /<option value="Vallejo">Vallejo<\/option>/);
  assert.match(html, /<option value="Warhammer Colour">Warhammer Colour \(Citadel\)<\/option>/);
});

test('a11yPanel: the contrast words are a painter’s, and the ratio stays (UX review F20)', async () => {
  const { a11yPanel } = await import('../src/js/ui.js');
  const c = (ratio, passAAText, passAALarge) => ({ a: '#111111', b: '#EEEEEE', labelA: 'Primary', labelB: 'Accent', ratio, passAAText, passAALarge });
  const html = a11yPanel({ names: [], sims: [], contrasts: [c(7.2, true, true), c(3.4, false, true), c(1.3, false, false)], collision: null });
  assert.match(html, /7\.2:1<\/div>[^]*?Strong light–dark contrast/);
  assert.match(html, /3\.4:1<\/div>[^]*?Medium light–dark contrast/);
  assert.match(html, /1\.3:1<\/div>[^]*?Weak: close in light and dark/);
  assert.doesNotMatch(html, /Fails AA|Passes AA|Large\/UI/);
  assert.match(html, /the WCAG 2\.1 contrast ratio/);   // the source of the number is still named
});

test('equivGroup: "almost the same colour", never "interchangeable"; the counts have the right number (F12, F19)', () => {
  const pt = (id, brand) => ({ id, name: id, brand, line: '—', hex: '#9A1115', type: 'layer' });
  const one = equivGroup('dark red', [pt('a', 'A')], () => 'none');
  assert.match(one, /Almost the same colour in the paint data \(ΔE 1 or less\): <strong>dark red<\/strong> · 1 paint in 1 brand\. /);
  assert.match(one, /approximate: compare the pots/);
  assert.doesNotMatch(one, /Interchangeable|1 paints|across/);
  assert.match(equivGroup('dark red', [pt('a', 'A'), pt('b', 'B'), pt('c', 'B')], () => 'none'), /· 3 paints in 2 brands\. /);
  assert.equal(equivGroup('dark red', [], () => 'none'), '');
});

test('hero badges the picked paint with its seed role (main/accent)', () => {
  const base = { id: 'c-red', hex: '#9A1115', name: 'Mephiston Red', brand: 'Citadel', line: 'Base', type: 'base' };
  assert.match(hero(base, false, () => 'none', 'main'), /class="seedbadge seed-main">main</);
  assert.match(hero(base, false, () => 'none', 'accent'), /class="seedbadge seed-accent">accent</);
  assert.doesNotMatch(hero(base, false, () => 'none'), /seedbadge/);
});

// the seed field's list (picker.js): the tiles of the browse grid, the rows of a search, the hex row
const tk = (k, v) => (v ? `${k}:${Object.values(v).join('|')}` : k);   // a stand-in for i18n.t: shows the key
const RED = { id: 'a', hex: '#9A1115', name: 'Red', dname: 'Red', brand: 'Citadel', line: 'Base', type: 'base' };
const TWIN = { id: 'd', hex: '#697068', name: 'Dawnstone', dname: 'Dawnstone (Layer)', brand: 'Citadel', line: 'Layer', type: 'layer' };
const LEAD = { id: 'm', hex: '#969696', name: 'Leadbelcher', dname: 'Leadbelcher', brand: 'Citadel', line: 'Base', type: 'metal' };

test('pickTile: a grid cell with the swatch, the display name, the brand and the mark badge', () => {
  const html = pickTile(TWIN, { id: 'pko3', k: 3, mark: 'owned' }, tk);
  assert.match(html, /^<div class="pkt" role="gridcell" id="pko3" data-k="3"/);
  assert.match(html, /class="pkn">Dawnstone \(Layer\)</);   // twins stay apart: the name carries the line
  assert.match(html, /cbadge owned/);
  // the display name already has the line, so the spoken name does not say it twice
  assert.match(html, /aria-label="Dawnstone \(Layer\), Citadel, owned"/);
  assert.doesNotMatch(html, /aria-selected/);   // only the active option gets aria-selected (picker.js)
});

test('pickTile: your pick has the pick ring and says so; a metallic has its finish mark in the swatch\'s ink', () => {
  const cur = pickTile(RED, { id: 'pko0', k: 0, current: true }, tk);
  assert.match(cur, /class="pkt cur"/);
  assert.match(cur, /aria-label="Red, Citadel Base, pkCurrentSaid"/);   // "not owned" is left out: it is most paints
  const metal = pickTile(LEAD, { id: 'pko1', k: 1, mark: 'want' }, tk);
  assert.match(metal, /class="sw fm fm-metal" style="background-color:#[0-9A-F]{6};--ink:#(15150F|FFFFFF)"/i);
  assert.match(metal, /class="pkb"><span>/, 'one finish icon: on the swatch, not also before the brand');
  assert.match(metal, /Leadbelcher, Citadel Base, metallic, on the shopping list/);
  assert.match(metal, /cbadge want/);
});

test('pickRow: an option row with brand · line · mark and the finish tag; a hex match shows the TRUE ΔE', () => {
  const plain = pickRow(TWIN, { id: 'pko5', k: 5, mark: 'want' }, tk);
  assert.match(plain, /role="option" id="pko5" data-k="5" aria-selected="false"/);
  assert.match(plain, /<b>Dawnstone<\/b><span class="pksub">Citadel · Layer · on the shopping list /);   // the row shows the line
  assert.doesNotMatch(plain, /pkde/);
  const m = { deltaE: 2.44, quality: { label: 'Good', tier: 'success' } };
  const hex = pickRow(LEAD, { id: 'pko6', k: 6, current: true, match: m }, tk);
  assert.match(hex, /class="pkcur">pkCurrent</);
  assert.match(hex, /class="finish finish-metal"/);
  assert.match(hex, /<span class="badge">ΔE 2\.4<\/span>/);
  assert.match(hex, /aria-label="Leadbelcher, Citadel Base, metallic, pkCurrentSaid, pkMatchSaid:Good\|2\.4"/);
});

test('pickUseRow: "Seed:" while the live hex is the seed, else "Use … as seed"; the colour is re-minted', () => {
  assert.match(pickUseRow('#9a1115', { id: 'pko0', k: 0, live: true }, tk), /<b>pkSeedLive:#9A1115<\/b><span class="pksub">pkSeedLiveSub</);
  assert.match(pickUseRow('#DECADE', { id: 'pko9', k: 9, coarse: true }, tk), /pkUseHex:#DECADE.*pkUseHexTap/);
  assert.match(pickUseRow('#DECADE', { id: 'pko9', k: 9 }, tk), /pkUseHexClick/);
  // a hex that is not one cannot reach the inline style (safeColor)
  const bad = pickUseRow('red;background:url(x)', { id: 'x', k: 0 }, tk);
  assert.doesNotMatch(bad, /url\(x\)/);
  assert.match(bad, /background-color:#000000/);
});

test('pickGroup: an APG listbox group named by its presentation title; menuTitle names a paint once', () => {
  assert.equal(pickGroup('pkgC', 'Closest paints', '<i></i>'),
    '<div role="group" aria-labelledby="pkgC"><div class="pkhead" role="presentation" id="pkgC">Closest paints</div><i></i></div>');
  assert.equal(menuTitle(RED), 'Red · Citadel Base');
  assert.equal(menuTitle(TWIN), 'Dawnstone (Layer) · Citadel');
});

test('segmented marks exactly one harmony active', () => {
  const html = segmented(['complementary', 'analogous', 'triadic'], 'analogous');
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
  assert.match(html, /data-h="analogous"[^>]*aria-pressed="true"/);
});

test('ladder steps: short visible name; full identity in the tip + aria-label', async () => {
  const { indexDataset } = await import('../src/js/data.js');
  const { buildScheme } = await import('../src/js/scheme.js');
  const { roleSlots } = await import('../src/js/ui.js');
  const idx = indexDataset({ version: 't', paints: [
    { id: 'c-layer-dawnstone', brand: 'Citadel', line: 'Layer', name: 'Dawnstone', hex: '#70746D', type: 'layer' },
    { id: 'c-dry-dawnstone', brand: 'Citadel', line: 'Dry', name: 'Dawnstone', hex: '#70746D', type: 'dry' },
  ] });
  const html = roleSlots(buildScheme(idx, '#70746D', 'shades', { ladder: 'wash' }), () => 'none');
  // visible row label = the SHORT name (no "(Layer)") — long qualifiers used to shove the row off-card
  assert.ok(html.includes('<div class="pn">Dawnstone</div>'), 'short name shown');
  // the full disambiguated identity is one tap/hover/focus away, and always spoken
  assert.ok(html.includes('<span class="celltip">Dawnstone (Layer) · Citadel</span>'), 'tip carries dname + brand');
  assert.ok(/aria-label="[^"]*Dawnstone \(Layer\), Citadel"/.test(html), 'aria-label carries the full identity');
  assert.ok(html.includes('tabindex="0"'), 'steps are keyboard-reachable');
});

test('ladder steps show the pot: the matched paint\'s colour and finish, not the target', async () => {
  const { indexDataset } = await import('../src/js/data.js');
  const { buildScheme } = await import('../src/js/scheme.js');
  const { roleSlots } = await import('../src/js/ui.js');
  const idx = indexDataset({ version: 't', paints: [
    { id: 'c-layer-a', brand: 'Citadel', line: 'Layer', name: 'Pot A', hex: '#72766F', type: 'layer' },
    { id: 'c-shade-b', brand: 'Citadel', line: 'Shade', name: 'Wash B', hex: '#3A3C38', type: 'shade' },
  ] });
  const scheme = buildScheme(idx, '#70746D', 'shades', { ladder: 'wash' });
  const html = roleSlots(scheme, () => 'none');
  const steps = scheme.roles[0].ladders[0].steps.filter(s => s.match && s.match.paint);
  assert.ok(steps.length, 'the ladder has pots');
  for (const s of steps) {
    const p = s.match.paint;
    if (p.hex.toUpperCase() !== s.idealHex.toUpperCase())
      assert.ok(html.includes(`background-color:${p.hex}`), `the ${s.key} chip draws the pot ${p.hex}`);
  }
  assert.match(html, /class="sw fm fm-wash" style="background-color:#3A3C38;--ink:#FFFFFF;/, 'a wash pot has its finish mark');
});

test('seed docks: chip on the seeded role, switch dock on the other, reserved row everywhere', () => {
  const dockVm = [
    { id: 'p0', kind: 'base', deg: 0, hex: '#87146E', match: null, dock: { type: 'chip', name: 'Faerzress Purple', hex: '#87146E' } },
    { id: 'p1', kind: 'partner', deg: 180, hex: '#146E24', match: null, dock: { type: 'switch', target: 'accent' } },
    { id: 'metal', kind: 'metal', hex: '#C8A13A', match: null },
  ];
  const html = livePalette(dockVm, { '#87146E': 'Primary', '#146E24': 'Accent' });
  assert.match(html, /class="seedchip" title="Faerzress Purple is the starting paint[^"]*">[^<]*<svg[^>]*>.*?<\/svg>Starting paint</, 'the tag says Starting paint and names the paint in its title');
  assert.ok(html.includes('data-seeddock="accent"'), 'switch dock targets the other role');
  assert.equal((html.match(/class="lcdock"/g) || []).length, 3, 'every column reserves the dock row (no-jiggle)');
  // disabled dock (neutral) carries the why and no live target semantics
  const disabledVm = [{ id: 'p1', kind: 'partner', deg: 180, hex: '#146E24', match: null, dock: { type: 'switch', target: 'accent', disabled: 'A neutral seed always holds Primary' } }];
  const dhtml = livePalette(disabledVm, { '#146E24': 'Accent' });
  assert.ok(dhtml.includes('aria-disabled="true"') && dhtml.includes('always holds Primary'), 'neutral dock disabled with the why');
});

test('equivalents source chips + the Plan-card jump carry the right hooks', async () => {
  const { equivSourceChips } = await import('../src/js/ui.js');
  const html = equivSourceChips([
    { hex: '#9A1115', label: 'Primary' }, { hex: '#094C96', label: 'Secondary' }, { hex: '#C8A13A', label: 'Metal' },
  ], '#094C96');
  assert.equal((html.match(/class="eqchip"/g) || []).length, 3);
  assert.ok(html.includes('data-eqsrc="#9A1115"'), 'chips carry the source hex');
  assert.ok(/data-eqsrc="#094C96" aria-pressed="true"/.test(html), 'active chip pressed');
  // the Plan card's jump: one per role, targeting the role's ideal
  const { indexDataset } = await import('../src/js/data.js');
  const { buildScheme } = await import('../src/js/scheme.js');
  const idx = indexDataset({ version: 't', paints: [{ id: 'r', brand: 'A', line: '—', name: 'Red', hex: '#9A1115', type: 'layer' }] });
  const slots = roleSlots(buildScheme(idx, '#9A1115', 'complementary'), () => 'none');
  assert.equal((slots.match(/data-goequiv=/g) || []).length, 4, 'every role card gets the jump');
  assert.ok(slots.includes('data-goequiv="#9A1115"'), 'jump targets the role ideal');
});

test('popChips routes its swatch through safeColor — no inline-style exception (§ui.js:11)', () => {
  const on = popChips([{ hex: '#9C1626', name: 'Crimson' }], '#9c1626');
  assert.match(on, /background-color:#9C1626;/);        // background-color, so finish overlays can layer
  assert.doesNotMatch(on, /style="background:/);
  assert.match(on, /aria-pressed="true"/);              // matching the active pop is case-insensitive
  // A colour that never came from rgbToHex/normHex must not escape into the STYLE block (it may
  // still appear escaped in data-pop — an attribute, not a CSS sink).
  const bad = popChips([{ hex: 'red;background-image:url(x)', name: 'Bad' }], null);
  assert.match(bad, /style="background-color:#000000;"/);
  assert.doesNotMatch(bad, /style="[^"]*background-image/);
});

test('value-harmony columns get a tone label, not a meaningless "0°"', async () => {
  const { toneTag } = await import('../src/js/ui.js');
  const { rgbToHsl, hexToRgb, hslToRgb, rgbToHex } = await import('../src/js/color.js');
  // Build the partners the way the recipes actually do (§7), so the labels are tested against real
  // inputs: `shades` moves ONLY lightness, `monochromatic` moves mostly saturation.
  const BASE = '#9A1115';
  const [h, sat, l] = rgbToHsl(hexToRgb(BASE));
  const step = (ds, dl) => rgbToHex(hslToRgb([h, Math.max(0, sat + ds), Math.max(0, Math.min(1, l + dl))]));
  const lighter = step(0, 0.12), darker = step(0, -0.12), softer = step(-0.34, 0);

  assert.equal(toneTag(lighter, BASE), 'Lighter');
  assert.equal(toneTag(darker, BASE), 'Darker');
  assert.equal(toneTag(softer, BASE), 'Softer');   // monochromatic: saturation is what moved

  const valueVm = [
    { id: 'p0', kind: 'base', deg: 0, hex: BASE, match: null },
    { id: 'p1', kind: 'partner', deg: 0, hex: darker, match: null },
    { id: 'p2', kind: 'partner', deg: 0, hex: lighter, match: null },
  ];
  const html = livePalette(valueVm, { [BASE]: 'Primary' });
  assert.doesNotMatch(html, />0°</, 'no bare 0° tags');
  assert.match(html, /class="lctag">Darker</);
  assert.match(html, /class="lctag">Lighter</);
});

/* ---- the matching note under the live palette (CLAUDE.md §3.6) ---- */
const T = { noteUmp: 'Use my paints: {mode}', umpPrefer: 'Prefer', umpOnly: 'Only', noteUmpPrefer: 'yours win when close',
  noteUmpOnly: 'from the {n} you own', noteUmpEmpty: 'none marked as owned yet', change: 'Change', openShelf: 'Open Shelf',
  noteContrast: 'Contrast and speed paints included', notePlan: 'Plan' };
const tt = (k, v) => (T[k] || k).replace(/\{(\w+)\}/g, (m, x) => (v && x in v ? String(v[x]) : m));
/** The visible text of an HTML string. A character scan, not a regex replace: one pass of /<[^>]+>/ can
 *  leave a tag behind (`<scr<b>ipt>`), which CodeQL flags as incomplete sanitisation. */
const text = html => {
  let out = '', inTag = false;
  for (const ch of html) {
    if (ch === '<') inTag = true;
    else if (ch === '>') inTag = false;
    else if (!inTag) out += ch;
  }
  return out.replace(/\s+/g, ' ').trim();
};
/** Each line's accessible name: its text without the aria-hidden glyph (the ✓, ○ or finish icon). */
const names = html => html.split('</button>').filter(Boolean)
  .map(b => text(b.replace(/<span[^>]*aria-hidden="true">.*?<\/span>/, '')));

test('matchNote: nothing at all when both settings are off', () => {
  assert.equal(matchNote({ collection: 'off', owned: 23, contrast: false }, tt), '');
});

test('matchNote: one line per active setting, each a button to its own control', () => {
  const html = matchNote({ collection: 'only', owned: 23, contrast: true, expanded: true }, tt);
  assert.equal((html.match(/<button /g) || []).length, 2);
  assert.match(html, /data-note="ump" aria-haspopup="dialog" aria-controls="settingsMenu" aria-expanded="true"/);
  assert.match(html, /data-note="contrast"/);
  assert.doesNotMatch(html.slice(html.indexOf('data-note="contrast"')), /aria-haspopup/);   // it goes to the Plan, not a dialog
  // the visible words ARE the accessible name; the dash before the target word is for screen readers only
  assert.deepEqual(names(html), ['Use my paints: Only · from the 23 you own — Change', 'Contrast and speed paints included — Plan']);
});

test('matchNote: Prefer says what it really does', () => {
  assert.deepEqual(names(matchNote({ collection: 'prefer', owned: 4 }, tt)), ['Use my paints: Prefer · yours win when close — Change']);
});

test('matchNote: an empty shelf says so and goes to the Shelf, not to ⋯', () => {
  const html = matchNote({ collection: 'prefer', owned: 0 }, tt);
  assert.match(html, /data-note="shelf"/);
  assert.doesNotMatch(html, /aria-haspopup/);
  assert.deepEqual(names(html), ['Use my paints: Prefer · none marked as owned yet — Open Shelf']);
});

test('matchNote: the Contrast line wears the Contrast finish icon, not the check', () => {
  const html = matchNote({ contrast: true }, tt);
  assert.match(html, /class="nk nk-contrast" aria-hidden="true"><svg/);
  assert.doesNotMatch(html, /#i-check/);
});

test('planControls: Use my paints is no longer in the Plan tab (it is in ⋯)', () => {
  const html = planControls('wash', false, { pots: 3 });
  assert.doesNotMatch(html, /data-collection|Use my collection/);
  assert.match(html, /data-ladder="wash" aria-pressed="true"/);
  assert.match(html, /id="inclContrast" aria-pressed="false"/);
});

test('roleSlots: the NMM recipe has its own Add action, in a slot that keeps its place (item 80)', () => {
  const pot = (id, hex) => ({ paint: { id, name: id, brand: 'A', line: '—', hex, type: 'layer' }, deltaE: 1, quality: { label: 'Excellent', tier: 'success' } });
  const rung = (key, id, hex) => ({ key, idealHex: hex, match: pot(id, hex) });
  const scheme = { roles: [{ role: 'Metal', weight: 'spot', idealHex: '#B5B5BD', match: null, shared: false, ladders: [],
    nmm: [rung('shadow', 'n1', '#404048'), rung('mid', 'n2', '#B5B5BD'), rung('highlight', 'n3', '#F4F4F8')] }] };
  const open = roleSlots(scheme, () => 'none');
  assert.match(open, /class="nmmslot"><button type="button" class="textact" data-addnmm>Add the 3 NMM pots</);
  // an owned rung and one on the list are not counted
  assert.match(roleSlots(scheme, id => ({ n1: 'owned', n2: 'want' }[id] || 'none')), /data-addnmm>Add the NMM pot</);
  // every rung owned or on the list: the slot stays, with words in place of the action
  const done = roleSlots(scheme, () => 'want');
  assert.match(done, /class="nmmslot"><span class="nmmdone" tabindex="-1">Owned or on the list</);
  assert.doesNotMatch(done, /data-addnmm/);
});

test('planControls: the main Add button counts the role pots only; the ladder pots are a second action (item 80)', () => {
  // each slot holds its button and its line in one cell; the state that is not shown is `.off` (it keeps its room)
  const both = planControls('wash', false, { pots: 3, steps: 7 });
  assert.match(both, /<span class="addact"><button class="btn sm primary" id="addGaps"[^>]*>\+ Add 3 pots to the shopping list</);
  assert.match(both, /<span class="addact"><button class="btn sm" id="addLadders"[^>]*>Add 7 ladder pots</);
  assert.match(both, /class="micro nogaps off" id="addDone" tabindex="-1">/);
  assert.match(both, /class="micro nogaps off" id="laddersDone" tabindex="-1">/);
  // one pot: the singular
  assert.match(planControls('wash', false, { pots: 1, steps: 1 }), />\+ Add 1 pot to the shopping list<[\s\S]*>Add 1 ladder pot</);
  // the role pots are done: their line takes the button's place (a landing spot for the focus), the ladders stay
  const laddersLeft = planControls('wash', false, { pots: 0, steps: 7 });
  assert.match(laddersLeft, /<span class="addact off"><button class="btn sm primary" id="addGaps"/);
  assert.match(laddersLeft, /class="micro nogaps" id="addDone" tabindex="-1">Role pots: owned or on the list</);
  assert.match(laddersLeft, /<span class="addact"><button class="btn sm" id="addLadders"/);
  // nothing left: two lines, and no line says "everything" (the NMM pots have their own action)
  const none = planControls('wash', false, {});
  assert.match(none, /class="micro nogaps" id="addDone" tabindex="-1">Role pots: owned or on the list</);
  assert.match(none, /class="micro nogaps" id="laddersDone" tabindex="-1">Ladder pots: owned or on the list</);
  assert.match(none, /<span class="addact off"><button class="btn sm" id="addLadders"/);
  assert.doesNotMatch(none, /[Ee]verything/);
  // See the list (F14): in its place from the start, shown when the shopping list holds a paint
  assert.match(none, /class="textact seelist off" id="seeList"/);
  assert.match(planControls('wash', false, { pots: 0, steps: 0, listed: 3 }), /class="textact seelist" id="seeList"[^>]*>See the list</);
});

test('matchNote: the "·" ends the bold head (no-break space), so a wrapped explanation never starts with it', () => {
  for (const html of [matchNote({ collection: 'only', owned: 3 }, tt), matchNote({ collection: 'prefer', owned: 0 }, tt)]) {
    assert.match(html, /<\/b> · <span class="mt">[^·]/);
    assert.doesNotMatch(html, /class="mt">·/);
  }
});

test('empty states: a heading, one sentence, one action that clears the filters (UX 4)', () => {
  assert.equal(shelfGrid([], () => 'none'), '', 'an empty grid holds no fake option');
  for (const [kind, head] of [['owned', 'No paints marked as owned yet'], ['want', 'Your shopping list is empty'], ['filter', 'No paints match']]) {
    const html = shelfEmpty(kind, 'red');
    assert.ok(html.startsWith(`<h3>${head}</h3><p>`), `${kind}: heading first`);
    assert.equal((html.match(/data-shelfclear/g) || []).length, 1, `${kind}: one action`);
  }
  assert.match(shelfEmpty('filter', '<b>'), /&lt;b&gt;/, 'the search words are escaped');
});

test('a Poor match says what it means and what to do (UX 4)', () => {
  const m = d => ({ paint: { id: 'x', name: 'X', brand: 'B', line: 'L', hex: '#123456', type: 'layer' }, deltaE: d, quality: { label: d > 10 ? 'Poor' : 'Loose', tier: d > 10 ? 'danger' : 'warning' } });
  assert.match(matchChip(m(13.2)), /class="poornote"><strong>No pot within ΔE 10\.<\/strong>/);
  assert.doesNotMatch(matchChip(m(9.9)), /poornote/, 'Loose (ΔE 10 or less) gets no note');
  assert.match(matchChip(null), /class="poornote"><strong>No pot is close\.<\/strong>/);
});

test('livePalette: a held role column acts on the role; a chosen pot shows its tag (hold-flow, A)', () => {
  const pot = { paint: { id: 'bg', name: 'Balthasar Gold', brand: 'Citadel', line: 'Base', hex: '#A77353', type: 'metal' }, deltaE: 22.9, quality: { label: 'Poor', tier: 'danger' } };
  const html = livePalette([
    { id: 'p0', kind: 'base', hex: '#6D774D', role: 'Primary', holdable: false, match: null },
    { id: 'held-Secondary', kind: 'held', hex: '#2F4A6B', role: 'Secondary', holdable: true, hold: 'lock', match: null },
    { id: 'metal', kind: 'metal', hex: '#A77353', role: 'Metal', holdable: true, hold: 'pot', match: pot },
  ], 'ideal');
  assert.match(html, /data-lock="r:Secondary"[^>]*aria-pressed="true"/, 'the lock toggles the role hold and shows pressed');
  assert.match(html, /data-edit="r:Secondary"/, 'an edit becomes a lock on the role');
  assert.match(html, /class="holdchip"[^>]*>.*?Pot chosen</, 'a chosen pot is a filled tag');
  assert.doesNotMatch(html, /data-lock="r:Metal"/, 'a chosen pot is changed in the Recipe, not locked over');
  assert.doesNotMatch(html, /data-lock="r:Primary"|data-lock="base"/, 'Primary is never held');
});

test('holdControls: a lock toggle with one fixed name, and a pot chooser; a chosen pot can be changed or released', () => {
  assert.equal(holdControls({ role: 'Primary' }, false), '', 'a role that cannot be held has no controls');
  const free = holdControls({ role: 'Metal' }, true);
  assert.match(free, /data-hold-lock="Metal" aria-pressed="false"[^>]*>.*Lock colour</);
  assert.match(free, /data-hold-pot="Metal" aria-haspopup="dialog">.*Choose pot…</);
  assert.match(holdControls({ role: 'Metal', hold: 'lock' }, true), /aria-pressed="true"[^>]*>.*Lock colour</, 'the name stays; only the pressed state changes');
  const pot = holdControls({ role: 'Metal', hold: 'pot' }, true);
  assert.match(pot, /class="holdchip"/);
  assert.match(pot, /data-hold-pot="Metal"[^>]*aria-label="Change the Metal pot">Change pot</);
  assert.match(pot, /data-hold-release="Metal"/);
});

test('holdNote: lists the holds, names a Poor one and by how much; nothing held, nothing shown', () => {
  assert.equal(holdNote([]), '');
  const html = holdNote([{ role: 'Secondary', kind: 'lock', name: 'Abyss Blue', deltaE: 1.5, poor: false },
    { role: 'Metal', kind: 'pot', name: 'Balthasar Gold', deltaE: 22.94, poor: true }]);
  assert.match(html, /Secondary \(colour\) · Metal \(Balthasar Gold\)/);
  assert.match(html, />Release both</);
  assert.match(html, /<b>Metal:<\/b> Balthasar Gold is ΔE 22\.9 from this scheme's metal \(Poor\)/);
  assert.equal((html.match(/class="hnwarn"/g) || []).length, 1, 'only the Poor hold gets a line');
});

test('potRows: each paint with its ΔE; the chosen one is marked; an empty search says what to try', () => {
  const m = { paint: { id: 'bg', name: 'Balthasar Gold', brand: 'Citadel', line: 'Base', hex: '#A77353', type: 'metal' }, deltaE: 22.9, quality: { label: 'Poor', tier: 'danger' } };
  const html = potRows([m], () => 'owned', 'bg');
  assert.match(html, /data-potid="bg" aria-current="true"/);
  assert.match(html, /ΔE 22\.9/);
  assert.match(html, /owned/);
  assert.match(potRows([]), /No paint matches/);
});

/* ---- saved schemes (PLAN §5 item 35) ---- */
import { schemeBar, schemeRow, schemesList } from '../src/js/ui.js';
const tr = (k, v = {}) => k + (Object.keys(v).length ? '(' + Object.entries(v).map(([a, b]) => `${a}=${b}`).join(',') + ')' : '');

test('schemeBar: not saved → Save; saved → name + Saved tag, no buttons; changed → name + Changed + Save + Save as new', () => {
  const none = schemeBar({ kind: 'none' }, tr);
  assert.match(none, /notSaved/);
  assert.match(none, /data-sb="save"/);
  assert.doesNotMatch(none, /data-sb="asnew"/);
  const saved = schemeBar({ kind: 'saved', name: 'Plague <Marine>' }, tr);
  assert.match(saved, /Plague &lt;Marine&gt;/, 'the name is escaped');
  assert.match(saved, /class="tag success">savedTag/);
  assert.doesNotMatch(saved, /data-sb=/);
  const changed = schemeBar({ kind: 'changed', name: 'Plague Marine' }, tr);
  assert.match(changed, /class="tag warning">changedTag/);
  assert.match(changed, /data-sb="update"/);
  assert.match(changed, /data-sb="asnew"/);
  for (const html of [none, saved, changed]) assert.match(html, /id="sbName" tabindex="-1"/, 'one landing spot for focus in every state');
});

const row = {
  id: 'abcd1234', name: 'Plague Marine', auto: 'Death Guard Green · triadic', saved: true, harmony: 'triadic',
  pots: [{ hex: '#6D774D' }, { hex: '#526A76' }, { hex: '#7A4967' }, { hex: '#737476', paint: { type: 'metal' } }],
  owned: 2, roles: 4, toBuy: 3, date: '29 Oct', renaming: false,
};

test('schemeRow: the strip carries the pots; the facts; one-tap actions with names', () => {
  const html = schemeRow(row, tr);
  assert.match(html, /class="scstrip" aria-hidden="true"/);
  assert.equal((html.match(/class="sw /g) || []).length, 4);
  assert.match(html, /class="sw fm fm-metal"/);
  assert.match(html, /data-scopen="abcd1234"/);
  assert.match(html, /Triadic · ownedOf\(n=2,of=4\)/);
  assert.match(html, /class="tag buy">nToBuy\(n=3\)/);
  assert.match(html, /data-screname="abcd1234" aria-label="renameNamed\(name=Plague Marine\)"/);
  assert.match(html, /data-scshare="abcd1234"/);
  assert.match(html, /data-scdelete="abcd1234"/);
  assert.doesNotMatch(html, /data-scsave/);
  assert.doesNotMatch(schemeRow({ ...row, toBuy: 0 }, tr), /tag buy/, 'no paints to buy → no tag');
  // Take to the store (item 37): only a scheme with paints to buy offers it, named for its scheme
  assert.match(html, /data-scstore="abcd1234" aria-haspopup="dialog" aria-label="storeNamed\(name=Plague Marine\)">takeToStoreShort/);
  assert.doesNotMatch(schemeRow({ ...row, toBuy: 0 }, tr), /data-scstore/);
});

test('schemeRow: a project never saved shows its automatic name and offers Save; renaming shows the field', () => {
  const proj = schemeRow({ ...row, name: '', saved: false }, tr);
  assert.match(proj, /class="scname auto">Death Guard Green · triadic/);
  assert.match(proj, /data-scsave="abcd1234"/);
  assert.doesNotMatch(proj, /data-screname/);
  assert.match(proj, /notSavedKept/);
  const ren = schemeRow({ ...row, renaming: true }, tr);
  assert.match(ren, /<input id="scRename"[^>]*value="Plague Marine"/);
  assert.match(ren, /<label class="sr-only" for="scRename">/);
  assert.match(ren, /data-scdone="abcd1234"/);
  assert.doesNotMatch(ren, /data-scopen/);
});

test('schemesList: saved first, then the projects under their own heading; nothing → the empty state', () => {
  const html = schemesList([{ ...row, id: 'p1aaaaaa', name: '', saved: false }, row], tr);
  assert.ok(html.indexOf('abcd1234') < html.indexOf('p1aaaaaa'), 'saved schemes come first');
  assert.match(html, /projectsNotSaved/);
  assert.doesNotMatch(schemesList([row], tr), /projectsNotSaved/);
  const empty = schemesList([], tr);
  assert.match(empty, /<h3>noSchemesTitle<\/h3>/);
  assert.match(empty, /data-scgo="studio"/);
});

/* ---- the Shelf's list: the rack walk (PLAN §5 item 36) ---- */
import { rackRow, rackGroups } from '../src/js/ui.js';
const dawn = { id: 'c-layer-dawnstone', name: 'Dawnstone', dname: 'Dawnstone (Layer)', brand: 'Citadel', line: 'Layer', hex: '#70746D', type: 'layer' };
const gold = { id: 'c-base-gold', name: 'Balthasar Gold', brand: 'Citadel', line: 'Base', hex: '#A77353', type: 'metal' };

test('rackRow: the plain name shows; the tick names the paint with its brand and line; aria-pressed is the owned state', () => {
  const html = rackRow({ paint: dawn, owned: false, countable: true, qty: 1, countOpen: false, forName: 'Plague Marine' }, tr);
  // the name is the way to Paint details (item 7): the words are the plain name, its name for a screen reader the full one
  assert.match(html, /class="rkname"><button type="button" class="pslink" data-psid="c-layer-dawnstone" title="Paint details" aria-label="Dawnstone \(Layer\)">Dawnstone</);
  // the tick: the plain name with the brand and the line, so two brands' "Ivory" and a line's twins stay apart (F21)
  assert.match(html, /data-rktick="c-layer-dawnstone" aria-pressed="false" aria-label="ownedName\(name=Dawnstone, Citadel · Layer\)"/);
  assert.match(html, /Citadel · Layer/);
  assert.match(html, /class="rkfor">forName\(name=Plague Marine\)/);
  assert.match(html, /data-rkcount="c-layer-dawnstone"/);
  assert.doesNotMatch(html, /rkstep/);
});

test('rackRow: an open count is a stepper; owned keeps the slot (no height change) but empties it', () => {
  const open = rackRow({ paint: dawn, owned: false, countable: true, qty: 2, countOpen: true }, tr);
  assert.match(open, /data-rkqty="-1"/);
  assert.match(open, /data-rkqty="1"/);
  assert.match(open, /<output class="rkn">nPots\(n=2\)<\/output>/);
  assert.doesNotMatch(open, /aria-live/, 'the count is said through say(), not a live region that is rebuilt');
  const one = rackRow({ paint: dawn, owned: false, countable: true, qty: 1, countOpen: true }, tr);
  assert.match(one, /onePot/);
  const done = rackRow({ paint: dawn, owned: true, struck: true, countable: true, qty: 1, countOpen: false }, tr);
  assert.match(done, /class="rkrow done"/);
  // owned before the list opened: the filled tick says so; the line through the name is only "ticked off the list"
  assert.match(rackRow({ paint: dawn, owned: true, countable: false, qty: 0 }, tr), /class="rkrow"/);
  assert.match(done, /<span class="rkslot"><\/span>/, 'the slot stays, empty');
  assert.match(done, /aria-pressed="true"/);
  const plain = rackRow({ paint: gold, owned: true, countable: false, qty: 0 }, tr);
  assert.doesNotMatch(plain, /rkslot/, 'a paint never on the list has no count slot');
  assert.match(plain, /class="sw rksw fm fm-metal"/, 'the finish mark');
});

test('rackGroups: one section per group, its title and count, rows in the given order', () => {
  const html = rackGroups([
    { key: 'Citadel · Base', title: 'Citadel · Base', rows: [{ paint: gold, owned: false, countable: true, qty: 1 }] },
    { key: '', title: 'Other paints', rows: [{ paint: dawn, owned: false, countable: true, qty: 1 }, { paint: gold, owned: true, countable: false, qty: 0 }] },
  ], tr);
  assert.equal((html.match(/<section class="rkgroup"/g) || []).length, 2);
  assert.match(html, /<span>Citadel · Base<\/span><span class="rkcount">1<\/span>/);
  assert.match(html, /<span>Other paints<\/span><span class="rkcount">2<\/span>/);
});

/* ---- "A metallic you own" (PLAN §5 item 79): a quality word with no grade ---- */
test('matchChip: the neutral word has no dot, no state colour and no "No pot within ΔE 10" note; the ΔE stays', () => {
  const own = { paint: gold, deltaE: 10.3, quality: { label: 'A metallic you own', tier: 'neutral' }, owned: true, adjust: null };
  const html = matchChip(own, () => 'owned');
  assert.match(html, /<div class="de"><span class="qplain">A metallic you own<\/span><span class="badge">ΔE 10\.3<\/span><\/div>/);
  assert.doesNotMatch(html, /class="dot"|poornote|var\(--neutral/);
  assert.match(html, /class="owntag"/, 'the owned tag is still there');
  // a graded word keeps its dot and its colour
  const poor = matchChip({ paint: gold, deltaE: 10.3, quality: { label: 'Poor', tier: 'danger' } }, () => 'none');
  assert.match(poor, /class="dot" style="background:var\(--danger\)"><\/span><span style="color:var\(--danger-text\)">Poor</);
  assert.match(poor, /poornote/);
});

/* ---- The list as an index, and the named grid (PLAN §5 item 78; UX review F05 to F07) ---- */
test('rackGroups: a folded group is a heading button with its counts; closed, it holds no rows', () => {
  const html = rackGroups([
    { key: 'Citadel · Base', title: 'Citadel · Base', fold: true, open: false, count: 57, owned: 0, rows: [] },
    { key: 'Citadel · Layer', title: 'Citadel · Layer', fold: true, open: true, count: 1, owned: 1,
      rows: [{ paint: dawn, owned: true, countable: false, qty: 0 }] },
  ], tr);
  assert.equal((html.match(/<section class="rkgroup rkfold/g) || []).length, 2);
  // closed: aria-expanded="false", a hidden list that the button controls, and no row
  assert.match(html, /<section class="rkgroup rkfold" aria-label="Citadel · Base">/);
  assert.match(html, /data-rkgroup="Citadel · Base" aria-expanded="false" aria-controls="rkg-0"/);
  assert.match(html, /<ul class="rklist" id="rkg-0" hidden><\/ul>/);
  // its name starts with the words on screen (WCAG 2.5.3) and says the count
  assert.match(html, /aria-label="rkGroupName\(title=Citadel · Base,paints=nPaints\(n=57\),owned=\)"/);
  assert.match(html, /<span class="rkname">Citadel · Base<\/span><span class="rkown"><\/span><span class="rkcount">57<\/span>/);
  // open: its rows, the owned count in words, and one paint is "1 paint"
  assert.match(html, /<section class="rkgroup rkfold open" aria-label="Citadel · Layer">/);
  assert.match(html, /data-rkgroup="Citadel · Layer" aria-expanded="true" aria-controls="rkg-1"/);
  assert.match(html, /aria-label="rkGroupOwned\(title=Citadel · Layer,paints=onePaint,owned=rkOwnedN\(n=1\)\)"/);
  assert.match(html, /<span class="rkown">rkOwnedN\(n=1\)<\/span>/);
  assert.match(html, /<ul class="rklist" id="rkg-1"><li class="rkrow"/);
  // the closed heading points right, the open one down: one icon each, from the icon set
  assert.match(html, /aria-expanded="false"[^>]*><svg class="ic"[^>]*><use href="#i-chevr"/);
  assert.match(html, /aria-expanded="true"[^>]*><svg class="ic"[^>]*><use href="#i-chev"\/>/);
});

test('rackGroups: a group with no fold is the plain heading, as the shopping list and the print use it', () => {
  const html = rackGroups([{ key: 'Citadel · Base', title: 'Citadel · Base', rows: [{ paint: gold, owned: false, countable: true, qty: 1 }] }], tr);
  assert.doesNotMatch(html, /rkfold|rktoggle|aria-expanded/);
});

test('shelfGrid: the grid of a search shows each name and brand under its cell; the plain grid does not', () => {
  const plain = shelfGrid([dawn, gold], () => 'none');
  assert.doesNotMatch(plain, /cellname/);
  const named = shelfGrid([dawn, gold], () => 'none', new Set(), { named: true });
  assert.equal((named.match(/class="cellname"/g) || []).length, 2);
  // the twin's full name, so Dawnstone (Layer) and Dawnstone (Dry) differ; then the brand
  assert.match(named, /<span class="cellname" aria-hidden="true"><span class="pkn">Dawnstone \(Layer\)<\/span><span class="pkb"><span>Citadel<\/span><\/span><\/span>/);
  // the option's name is still its aria-label, and the caption is inside the cell (a tap on it marks the cell)
  assert.match(named, /role="option" data-id="c-layer-dawnstone"[^>]*aria-label="Dawnstone \(Layer\), Citadel — [^"]+"[^>]*>.*?<span class="cellname"/);
});

/* ---- Not on the rack (PLAN §5 item 38) ---- */
import { rackRow as rackRow38, storeCarries } from '../src/js/ui.js';
const t38 = (k, v = {}) => k + (Object.keys(v).length ? '(' + Object.entries(v).map(([a, b]) => `${a}=${b}`).join(',') + ')' : '');
const red = { id: 'cit-red', brand: 'Citadel', line: 'Base', name: 'Mephiston Red', hex: '#960C09', type: 'base' };
const carm = { id: 'val-carm', brand: 'Vallejo', line: 'Model Color', name: 'Carmine Red', hex: '#97211F', type: 'base' };
const red2 = { id: 'ap-red', brand: 'Army Painter', line: 'Warpaints', name: 'Pure Red', hex: '#9C1A1D', type: 'layer' };

test('rackRow: a to-buy row has Not on the rack? in its count row; open, it lists swaps with true ΔE, label and Use', () => {
  const closed = rackRow38({ paint: red, countable: true, owned: false, qty: 1, canSwap: true }, t38);
  assert.match(closed, /data-rknot="cit-red" aria-expanded="false" aria-controls="rks-cit-red"/);
  assert.match(closed, /aria-label="notOnRackFor\(name=Mephiston Red\)"/);
  assert.doesNotMatch(closed, /rkswaps/);
  const open = rackRow38({ paint: red, countable: true, owned: false, qty: 1, canSwap: true,
    swaps: { notCarried: true, list: [{ paint: carm, deltaE: 4.2, quality: { label: 'Fair', tier: 'warning' }, owned: true }] } }, t38);
  assert.match(open, /aria-expanded="true"/);
  assert.match(open, /id="rks-cit-red" role="group"/);
  assert.match(open, /notCarried\(brand=Citadel\)/);
  assert.match(open, /ΔE 4\.2<\/span> <span class="tag warning">Fair/);
  assert.match(open, /data-rkuse="val-carm" data-for="cit-red" aria-label="useInPlace\(name=Carmine Red,was=Mephiston Red\)"/);
  assert.match(open, /ownmini/, 'an owned swap says so');
  const poor = rackRow38({ paint: red, countable: true, qty: 1, canSwap: true,
    swaps: { list: [{ paint: carm, deltaE: 12, quality: { label: 'Poor', tier: 'danger' } }] } }, t38);
  assert.match(poor, /noCloseSwap/); assert.match(poor, /tag danger/);
  assert.match(rackRow38({ paint: red, countable: true, qty: 1, canSwap: true, swaps: { list: [] } }, t38), /noSwap/);
  assert.doesNotMatch(rackRow38({ paint: red, countable: true, owned: true, qty: 0, canSwap: false }, t38), /data-rknot/, 'a ticked row has no toggle');
});

test('rackRow: a swap made in this visit says what it replaced; Undo only while it is still to buy', () => {
  const sw = rackRow38({ paint: carm, countable: true, owned: false, qty: 1, insteadOf: red }, t38);
  assert.match(sw, /inPlaceOf\(name=Mephiston Red\)/);
  assert.match(sw, /data-rkunswap="val-carm"/);
  assert.doesNotMatch(sw, /data-rknot/, 'no toggle unless the row can swap');
  // a row that is a swap can be missing from the rack too (item 69): its swaps are for the paint it replaced
  const again = rackRow38({ paint: carm, countable: true, owned: false, qty: 1, insteadOf: red, canSwap: true,
    swaps: { of: red, list: [{ paint: red2, deltaE: 2.1, quality: { label: 'Good', tier: 'success' } }] } }, t38);
  assert.match(again, /data-rkunswap="val-carm"/, 'Undo stays');
  assert.match(again, /data-rknot="val-carm" aria-expanded="true"/);
  assert.match(again, /role="group" aria-label="swapsFor\(name=Mephiston Red\)"/);
  assert.match(again, /swapsOf\(name=Mephiston Red\)/);
  assert.match(again, /data-rkuse="ap-red" data-for="val-carm" aria-label="useInPlace\(name=Pure Red,was=Mephiston Red\)"/);
  const againOff = rackRow38({ paint: carm, countable: true, qty: 1, insteadOf: red, canSwap: true, swaps: { of: red, notCarried: true, list: [] } }, t38);
  assert.match(againOff, /notCarriedOf\(brand=Vallejo,name=Mephiston Red\)/);
  // a wash-class paint (item 68): one line says its colours are rough, before the list; none with no swap
  const wash = { id: 'ap-wash', brand: 'Army Painter', line: 'Wash', name: 'Dark Tone', hex: '#0C060E', type: 'wash' };
  const rough = rackRow38({ paint: wash, countable: true, qty: 1, canSwap: true, swaps: { rough: true, list: [{ paint: wash, deltaE: 0.8, quality: { label: 'Good', tier: 'success' } }] } }, t38);
  assert.match(rough, /<p class="rksnote">washRough<\/p>.*class="rkswap"/s);
  assert.doesNotMatch(rackRow38({ paint: wash, countable: true, qty: 1, canSwap: true, swaps: { rough: true, list: [] } }, t38), /washRough/);
  assert.doesNotMatch(again, /washRough/);
  // a wash or shade to buy (way C): the gap in degrees and its words in place of ΔE, and a line that says what it is
  const gapped = rackRow38({ paint: wash, countable: true, qty: 1, canSwap: true, swaps: { rough: true,
    list: [{ paint: wash, deltaE: 50.5, gap: 1.4, quality: { label: 'Close colour', tier: 'success' } }] } }, t38);
  assert.match(gapped, /<p class="rksnote">washGap<\/p>/); assert.doesNotMatch(gapped, /washRough/);
  assert.match(gapped, /<span class="mono">gapDeg\(n=1\)<\/span> <span class="tag success">Close colour<\/span>/);
  assert.doesNotMatch(gapped, /ΔE/, 'no ΔE beside a gap: the two would not agree');
  const farGap = rackRow38({ paint: wash, countable: true, qty: 1, canSwap: true, swaps: { list: [{ paint: wash, deltaE: 3, gap: 21, quality: { label: 'Other colour', tier: 'danger' } }] } }, t38);
  assert.match(farGap, /noCloseSwap/, 'a best gap over 8° says none is close');
  assert.doesNotMatch(rackRow38({ paint: carm, countable: true, owned: true, qty: 0, insteadOf: red }, t38), /data-rkunswap/);
});

test('swapRowPlan: a paint to buy always has a row, under its own rack heading when the filters show it', async () => {
  const { swapRowPlan } = await import('../src/js/ui.js');
  const plan = (cameRow, leftRow, leftStays, cameShows, undo = false) => swapRowPlan({ cameRow, leftRow, leftStays, cameShows, undo });
  // the shopping list (the status filter shows only paints to buy)
  assert.equal(plan(false, true, false, true), 'rebuild', 'Use, a new swap: it goes under its own heading (item 70)');
  assert.equal(plan(true, true, false, true), 'rebuild', 'Use, the swap was on the list: the original goes, the counts are right');
  assert.equal(plan(false, true, false, true, true), 'rebuild', 'Undo: the original goes back under its own heading');
  // Undo, the swap was to buy before the Use, so it stays. It was replaced by the original, and a paint to buy
  // was missing from the list (item 67)
  assert.equal(plan(false, true, true, true, true), 'rebuild', 'Undo, the swap stays: the two rows');
  // a list of all paints: each paint has its row already, nothing moves
  assert.equal(plan(true, true, true, true), 'update');
  assert.equal(plan(true, true, true, true, true), 'update');
  assert.equal(plan(true, false, false, true), 'update');
  // a filter hides the paint that came (a search for the original's name)
  assert.equal(plan(false, true, false, false), 'replace', 'Use: the swap must show, so it takes the row');
  assert.equal(plan(false, true, true, false), 'replace', 'Use, the search still matches the original: the same');
  assert.equal(plan(true, true, false, false), 'remove');
  assert.equal(plan(false, true, false, false, true), 'replace', 'Undo, the swap goes: the original takes its row back');
  assert.equal(plan(false, true, true, false, true), 'update', 'Undo, the swap is still to buy: it keeps its row, never replaced');
  assert.equal(plan(false, false, false, false), 'rebuild', 'no row to work with');
});

test('storeCarries: one toggle per brand, pressed while the store carries it; nothing with no brands', () => {
  const html = storeCarries(['Citadel', 'Vallejo'], new Set(['Vallejo']), t38);
  assert.match(html, /data-rkbrand="Citadel" aria-pressed="true"/);
  assert.match(html, /data-rkbrand="Vallejo" aria-pressed="false"/);
  assert.match(html, /role="group" aria-labelledby="rkStoreLab"/);
  assert.equal(storeCarries([], new Set(), t38), '');
});

test('holdControls: a swapped pot names the pot it replaced, with Use the original', () => {
  const html = holdControls({ role: 'Accent', hold: 'pot', swappedFrom: red }, true);
  assert.match(html, /Swapped in the store for Mephiston Red/);
  assert.match(html, /data-hold-original="Accent"/);
  assert.doesNotMatch(holdControls({ role: 'Accent', hold: 'pot' }, true), /swapnote/);
});

// ---- The maker's ladder (docs/TONE_LADDERS.md, direction A) ----
test('a paint that is no longer made says so beside its finish tag, and its swaps open with the reason', async () => {
  const { goneTag } = await import('../src/js/ui.js');
  const old = { ...red, id: 'cit-old', name: 'Old Red', discontinued: true };
  assert.equal(goneTag(red), ''); assert.equal(goneTag(null), '');
  assert.match(goneTag(old), /class="tag gone">No longer made</);
  assert.match(rackRow38({ paint: old, countable: true, qty: 1, canSwap: true }, t38), /tag gone/);
  assert.doesNotMatch(rackRow38({ paint: red, countable: true, qty: 1, canSwap: true }, t38), /tag gone/);
  const open = rackRow38({ paint: old, countable: true, qty: 1, canSwap: true,
    swaps: { gone: true, notCarried: true, list: [{ paint: carm, deltaE: 1.2, quality: { label: 'Excellent', tier: 'success' } }] } }, t38);
  assert.match(open, /goneNote\(name=Old Red\)/);
  assert.doesNotMatch(open, /notCarried\(/, 'one reason: no store has it, whatever it carries');
  assert.match(hero(old, false), /tag gone/);
});

test('roleSlots: a wash chosen by its colour shows the gap, with the reason in its name and its title', () => {
  const pot = { id: 'sh', name: 'Drakenhof Nightshade', brand: 'Warhammer Colour', line: 'Shade', hex: '#7D8FA6', type: 'shade' };
  const base = { id: 'b', name: 'Macragge Blue', brand: 'Warhammer Colour', line: 'Base', hex: '#0D407F', type: 'base' };
  const m = p => ({ paint: p, deltaE: 1, quality: { label: 'Excellent', tier: 'success' } });
  const role = wash => ({ role: 'Primary', weight: 60, idealHex: '#0D407F', match: m(base), ladders: [{ style: 'wash', label: 'Wash · base · highlight',
    steps: [wash, { key: 'base', idealHex: '#0D407F', match: m(base) }] }] });
  const byGap = roleSlots({ roles: [role({ key: 'wash', idealHex: '#062A5C', match: { ...m(pot), deltaE: 51.5, gap: 6.7 }, media: 'wash', gap: 6.7 })] }, () => 'none', new Set(), tr);
  assert.match(byGap, /class="stepgap" title="stepByGap">gapDeg\(n=7\)</);
  assert.match(byGap, /aria-label="wash: Drakenhof Nightshade, Warhammer Colour, gapDeg\(n=7\)\. stepByGap"/);
  const byDE = roleSlots({ roles: [role({ key: 'wash', idealHex: '#062A5C', match: m(pot), media: 'wash' })] }, () => 'none', new Set(), tr);
  assert.doesNotMatch(byDE, /stepgap|gapDeg/);
  // with no translator, plain English
  assert.match(roleSlots({ roles: [role({ key: 'wash', idealHex: '#062A5C', match: m(pot), media: 'wash', gap: 3.2 })] }, () => 'none'), />gap 3°</);
});

test('the finish mark (item 51): one icon per finish kind, from one table; the colour field has no gradient', async () => {
  const { readFileSync } = await import('node:fs');
  const { FINISH_ICONS, finishKind } = await import('../src/js/data.js');
  const { fxCls, finishTag, finishGlyph, swatch } = await import('../src/js/ui.js');
  const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');
  // app.css's masks are the table's own paths (the icon set's stroke: 2.25px, square ends, mitred joins)
  for (const [kind, g] of Object.entries(FINISH_ICONS)) {
    const m = new RegExp(`--fm-${kind}: url\\("data:image/svg\\+xml,([^"]+)"\\);`).exec(css);
    assert.ok(m, `no mask for ${kind}`);
    const svg = decodeURIComponent(m[1]);
    const want = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'>`
      + (g.stroke ? `<path d='${g.stroke}' fill='none' stroke='#000' stroke-width='2.25' stroke-linecap='square' stroke-linejoin='miter'/>` : '')
      + (g.fill ? `<path d='${g.fill}'/>` : '') + '</svg>';
    assert.equal(svg, want, kind);
    assert.match(css, new RegExp(`\\.fm-${kind} \\{ --fm: var\\(--fm-${kind}\\); \\}`), `${kind} has its class`);
  }
  // no gradient, sheen or image on a swatch (§2: every pixel of the colour field is the hex)
  for (const line of css.split('\n')) {
    if (/^\.(sw|cell|lctop|lcpot)[.\s,{]/.test(line)) assert.doesNotMatch(line, /gradient|background-image/, line.slice(0, 60));
  }
  assert.doesNotMatch(css, /--metal-sheen/);
  // the classes, and the ink only where there is a mark
  assert.equal(fxCls({ type: 'base' }), ''); assert.equal(fxCls(null), '');
  assert.equal(fxCls({ type: 'shade' }), ' fm fm-wash');
  assert.equal(fxCls({ type: 'effect', fx: 'texture' }), ' fm fm-texture');
  assert.equal(fxCls({ type: 'effect' }), ' fm fm-effect', 'an effect with no fx still has an icon');
  assert.match(swatch('#101010', 'x' + fxCls({ type: 'metal' })), /--ink:#FFFFFF;/);
  assert.match(swatch('#F0F0F0', 'x' + fxCls({ type: 'metal' })), /--ink:#15150F;/);
  assert.doesNotMatch(swatch('#F0F0F0', 'x'), /--ink/);
  // the tag: the paint's kind as the icon, its type as the word; a bare type still works
  assert.match(finishTag({ type: 'effect', fx: 'gloss' }), /class="finish finish-effect"><svg[^>]*><path d="M3\.75 10a6\.25/);
  assert.match(finishTag('metal'), /<svg.*metallic<\/span>$/);
  assert.equal(finishTag({ type: 'layer' }), ''); assert.equal(finishTag('base'), '');
  // a flat paint with a finish in its name (dataset 1.11.0): its icon and its word
  assert.equal(fxCls({ type: 'layer', fx: 'fluo' }), ' fm fm-fluo');
  assert.match(finishTag({ type: 'layer', fx: 'fluo' }), /class="finish finish-layer"><svg.*fluorescent<\/span>$/);
  assert.match(finishTag({ type: 'layer', fx: 'gloss' }), /gloss<\/span>$/);
  assert.notEqual(finishGlyph('contrast'), finishGlyph('wash'), 'contrast has an icon of its own');
  assert.equal(finishKind({ type: 'glaze' }), 'wash');
});

test('the finish mark reads on every non-flat paint: its ink is 3:1 or more against the paint (WCAG 1.4.11)', async () => {
  const { readFileSync } = await import('node:fs');
  const { finishKind } = await import('../src/js/data.js');
  const { contrastRatio } = await import('../src/js/a11y.js');
  const { textOn } = await import('../src/js/color.js');
  const paints = JSON.parse(readFileSync(new URL('../src/data/paints.json', import.meta.url))).paints.filter(p => finishKind(p));
  assert.ok(paints.length > 700);
  let low = Infinity;
  for (const p of paints) low = Math.min(low, contrastRatio(p.hex, textOn(p.hex)));
  assert.ok(low >= 4, `lowest ${low.toFixed(2)}:1`);
});

test('matchNote: the Brand line shows only with a mode and a brand, and opens the settings', () => {
  const on = matchNote({ brandMode: 'prefer', brand: 'Vallejo', expanded: true }, tr);
  assert.match(on, /data-note="brand" aria-haspopup="dialog" aria-controls="settingsMenu" aria-expanded="true"/);
  assert.match(on, /noteBrand\(mode=brandPrefer,brand=Vallejo\)/); assert.match(on, /noteBrandPrefer/);
  assert.match(matchNote({ brandMode: 'only', brand: 'P3' }, tr), /noteBrandOnly/);
  assert.equal(matchNote({ brandMode: 'prefer', brand: '' }, tr), '', 'no brand: it changes nothing, so no line');
  assert.equal(matchNote({ brandMode: 'any', brand: 'Vallejo' }, tr), '');
  // with Use my paints, both lines show, Use my paints first
  const both = matchNote({ collection: 'prefer', owned: 3, brandMode: 'only', brand: 'P3' }, tr);
  assert.ok(both.indexOf('data-note="ump"') < both.indexOf('data-note="brand"'));
});

test('makerLadder: a family with a name of its own says what it is (a Reaper triad)', () => {
  const tones = [1, 2, 3].map(n => ({ id: 't' + n, name: 'Tone ' + n, brand: 'Reaper', line: 'Master Series', hex: '#501325', type: 'layer', tone: n }));
  const html = makerLadder({ id: 'reaper-triad-09701', name: 'Blood Colors', brand: 'Reaper', line: 'Master Series', label: 'Reaper triad', tones, current: 't2' });
  assert.match(html, /Blood Colors · Reaper triad: the maker's 3 tones/);
  assert.match(html, /aria-label="Blood Colors, the maker's 3 tones, darkest first"/);
  assert.match(html, /Tone 2 of 3: Tone 2, Reaper, your pot/);
  // with no label (Tone Pro before 1.12.0's field), the line still shows
  assert.match(makerLadder({ name: 'Ultramar Blue', line: 'Tone Pro', tones, current: 't1' }), /Ultramar Blue · Tone Pro: the maker's 3 tones/);
});

test('makerLadder: a triad that the maker gave no name says only what it is (a Two Thin Coats triad)', () => {
  const tones = ['Berserker Red', 'Sanguine Scarlet', 'Demon Red'].map((name, i) => ({ id: 't' + i, name, brand: 'Two Thin Coats', line: 'Wave 1', hex: '#901010', type: 'layer', tone: i + 1 }));
  const html = makerLadder({ id: 'two-thin-coats-triad-berserker-red', name: '', brand: 'Two Thin Coats', line: 'Wave 1', label: 'Two Thin Coats triad', tones, current: 't1' });
  assert.match(html, /class="ladcap famcap">Two Thin Coats triad: the maker's 3 tones</, 'no empty name and no stray dot');
  assert.match(html, /role="group" aria-label="Two Thin Coats triad, the maker's 3 tones, darkest first"/);
  assert.doesNotMatch(html, /undefined|> · /);
});

test('the paint detail sheet (item 7): the paint, its mark, the three lists with the true ΔE, and the ways on', async () => {
  const { paintSheet, detailsLink } = await import('../src/js/ui.js');
  const m = (p, deltaE, label, tier, extra = {}) => ({ paint: p, deltaE, quality: { label, tier }, ...extra });
  const d = { paint: red, mark: 'owned', owned: 2, canStart: true, back: null, markOf: id => (id === 'val-carm' ? 'owned' : 'none'),
    same: [m(red2, 0.6, 'Indistinguishable', 'success')], other: [m(carm, 2.1, 'Good', 'success')],
    shelf: [m(carm, 4.8, 'Fair', 'warning', { adjust: 'darken slightly' })] };
  const html = paintSheet(d, tr);
  // the mark: three segments, the paint's own one pressed
  assert.match(html, /role="group" aria-label="psMark"/);
  assert.match(html, /data-psmark="owned" aria-pressed="true"/); assert.match(html, /data-psmark="want" aria-pressed="false"/);
  // each list, with its heading; a row opens that paint, shows the true ΔE and its label, and its mark
  for (const k of ['psSame', 'psOther', 'psShelf']) assert.match(html, new RegExp(`<h3 class="pshead">${k}</h3>`));
  assert.match(html, /data-psid="ap-red"[\s\S]*?Indistinguishable[\s\S]*?ΔE 0\.6/);
  assert.match(html, /psAdjust\(how=darken slightly\)/, 'the shelf row says how to move the paint');
  assert.match(html, /data-buy="ap-red"/, 'a paint that is not owned has the buy toggle');
  assert.match(html, /owntag/, 'an owned row says so');
  assert.match(html, /data-psstart/); assert.doesNotMatch(html, /data-psback/);
  assert.match(html, /class="mono">#960C09</);
  // no group: no "same colour" heading. Nothing owned, or only this paint: a sentence, not an empty list.
  const lone = paintSheet({ ...d, same: [], shelf: [], owned: 0, canStart: false, back: carm }, tr);
  assert.doesNotMatch(lone, /psSame/); assert.match(lone, /psShelfNone/); assert.doesNotMatch(lone, /data-psstart/);
  assert.match(lone, /data-psback[^>]*>.*psBack\(name=Carmine Red\)/);
  assert.match(paintSheet({ ...d, shelf: [], owned: 1 }, tr), /psShelfOnly/);
  // a non-flat paint and a paint that is no longer made say so
  assert.match(paintSheet({ ...d, paint: { ...red, type: 'shade', discontinued: true } }, tr), /fm fm-wash[\s\S]*finish finish-shade[\s\S]*tag gone/);
  // the ways in: a paint's name is a button to its details, and a ladder step is too
  assert.equal(detailsLink(red, 'Mephiston Red'), '<button type="button" class="pslink" data-psid="cit-red" title="Paint details">Mephiston Red</button>');
  const slots = roleSlots({ roles: [{ role: 'Primary', weight: 60, idealHex: '#960C09', match: m(red, 0, 'Indistinguishable', 'success'),
    ladders: [{ style: 'wash', label: 'L', steps: [{ key: 'base', idealHex: '#960C09', match: m(red, 0, 'Indistinguishable', 'success') }] }] }] }, () => 'none');
  assert.match(slots, /class="nm"><button type="button" class="pslink" data-psid="cit-red"/);
  assert.match(slots, /class="step" tabindex="0" role="button" data-psid="cit-red" aria-label="base: Mephiston Red, Citadel"/);
});

import { makerLadder, equivalentsPanel } from '../src/js/ui.js';
test("makerLadder: every tone in order, the pot marked in words, no ΔE (the maker's steps are not matches)", () => {
  const t = (n, hex) => ({ id: `b${n}`, brand: 'Warhammer Colour', line: 'Tone Pro', name: `Ultramar Blue ${n}`, hex, type: 'layer', tone: n });
  const fam = { id: 'citadel-tone-pro-ultramar-blue', name: 'Ultramar Blue', brand: 'Warhammer Colour', line: 'Tone Pro',
    tones: [t(1, '#001A42'), t(2, '#0F3062'), t(3, '#0D4F88'), t(4, '#436CA1'), t(5, '#6D9ECF')], current: 'b3' };
  const html = makerLadder(fam);
  assert.equal((html.match(/class="step/g) || []).length, 5);
  assert.equal((html.match(/class="step cur"/g) || []).length, 1, 'one pot');
  assert.match(html, /Tone 3 of 5: Ultramar Blue 3, Warhammer Colour, your pot/);
  assert.match(html, /Ultramar Blue · Tone Pro: the maker's 5 tones/);
  assert.match(html, /role="group" aria-label="Ultramar Blue, the maker's 5 tones, darkest first"/);
  assert.doesNotMatch(html, /ΔE/);
  assert.ok(html.indexOf('#001A42') < html.indexOf('#6D9ECF'), 'darkest first');
  assert.equal(makerLadder(null), '');
});

// ---- The page never grows wider than a phone (PLAN §5 item 58; CLAUDE.md §3.6 "No horizontal page scroll") ----
test("main's column may shrink below its content: minmax(0, 1fr), never a bare 1fr", async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');
  // A bare 1fr is minmax(auto, 1fr): the column grows to its widest content's min-content width. With ten brands on the
  // shopping list, the Shelf list's sideways-scrolling "This store carries" row (~1,100px) made a 360px page 936px wide.
  const mainRules = [...css.matchAll(/^main(\[[^\]]*\])?\s*\{[^}]*\}/gm)].map(m => m[0]).filter(r => /grid-template-columns/.test(r));
  assert.ok(mainRules.length >= 2, 'the main rules are found');
  for (const r of mainRules) assert.match(r, /grid-template-columns:\s*minmax\(0,\s*1fr\)/, r);
  assert.match(css, /^\.shelf \{[^}]*min-width: 0/m, '.shelf may shrink');
  assert.match(css, /\.rkchips \{[^}]*overflow-x: auto[^}]*min-width: 0/, 'the store row scrolls inside the page');
});

test('Other brands: the In select and its two views (item 81)', () => {
  const eq = [{ paint: { id: 'v1', name: 'Carmine Red', brand: 'Vallejo', line: 'Model Color', hex: '#A01020', type: 'base' }, deltaE: 4.2, quality: { label: 'Fair', tier: 'warning' } }];
  const brands = ['Vallejo', 'Warhammer Colour'];
  // no view: the list as before, with no select (the pot dialog and older callers)
  assert.doesNotMatch(equivalentsPanel('X', eq, () => 'none'), /eqBrand/);
  // each brand: the select's first option is chosen, and the words say "each other brand" for a paint
  const each = equivalentsPanel('Mephiston Red (Warhammer Colour)', eq, () => 'none', { brands, brand: '', own: 'Warhammer Colour' });
  assert.match(each, /<label class="micro" for="eqBrand">In<\/label>/);
  assert.match(each, /<option value="" selected>Each brand: its best match<\/option>/);
  assert.match(each, /<option value="Warhammer Colour">Warhammer Colour \(Citadel\)<\/option>/);
  assert.match(each, /The closest match to <strong>Mephiston Red \(Warhammer Colour\)<\/strong> in each other brand \(ΔE 2000\)/);
  // a colour has no brand of its own
  assert.match(equivalentsPanel('Accent · #09960C', eq, () => 'none', { brands, brand: '' }), /in each brand \(ΔE 2000\)/);
  // one brand: its option is chosen and the words name it; the true ΔE and its label stay on the row (§2)
  const one = equivalentsPanel('Mephiston Red (Warhammer Colour)', eq, () => 'none', { brands, brand: 'Vallejo', own: 'Warhammer Colour' });
  assert.match(one, /<option value="Vallejo" selected>Vallejo<\/option>/);
  assert.match(one, /The closest matches to <strong>.*<\/strong> in <strong>Vallejo<\/strong>/);
  assert.match(one, /ΔE 4\.2/);
  assert.match(one, /Fair/);
  // a brand with no paint for this: the select stays, so the painter can choose another brand
  const none = equivalentsPanel('X', [], () => 'none', { brands, brand: 'Vallejo' });
  assert.match(none, /eqBrand/);
  assert.match(none, /No paint of Vallejo/);
});

test('the hero has a way to Other brands, named for the paint (F10)', () => {
  const html = hero({ id: 'x', hex: '#9A1115', name: 'Mephiston Red', brand: 'A', line: 'Base', type: 'base' }, false, () => 'none', 'main');
  assert.match(html, /data-heroequiv[^>]*aria-label="Other brands for Mephiston Red"/);
  assert.match(html, /<span class="hjw">Other brands<\/span>/);
  // the tag, the paint's line, the way to Other brands and the mark are one unit: a row of its own on a phone
  assert.match(html, /<span class="herorow2">.*herometa.*data-heroequiv.*herobuy.*<\/span>$/s);
  assert.match(hero({ hex: '#711A1A', name: 'Custom #711A1A', custom: true }, false, () => 'none', 'main'), /aria-label="Other brands for this colour"/);
});

test('the tip link starts hidden and is not in the pages that the iPhone app also shows (CLAUDE_NATIVE §8)', () => {
  const page = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.match(page('index.html'), /<div id="aboutTip" hidden>/);
  assert.equal(page('index.html').match(/ko-fi\.com/g).length, 1);   // one link, inside #aboutTip; no widget
  for (const f of ['support.html', 'privacy.html']) assert.doesNotMatch(page(f), /ko-?fi/i);
});

test('no rule gives a select display: block, which puts its chevron under its label (§3.5 Select)', () => {
  const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');
  // the selects' own classes, and the selectors that end in the element itself
  const blocks = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([, sel, body]) =>
    /(^|[\s,])(\.brandsel|\.storewhich|select)(\.[\w-]+)?\s*(,|$)/.test(sel.replace(/\/\*[\s\S]*?\*\//g, '').trim()) && /display:\s*(inline-)?block/.test(body));
  assert.deepEqual(blocks.map(b => b[1].trim()), []);
});
