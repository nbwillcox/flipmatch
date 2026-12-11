// Static deck + backs validator (dev-only). Usage: node tools/check_decks.mjs [deckId ...]
// Loads js/decks/registry.js and every deck file in a VM sandbox, then checks the DESIGN.md "Deck API" rules.
// Exit code 1 if any deck has errors. Warnings do not fail.
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('../', import.meta.url);
const DECKS = ['fantasy', 'blooms', 'scifi', 'emoji', 'vistas', 'ocean', 'critters', 'sweets', 'pixel', 'fruit'];
const want = process.argv.slice(2);
const ctx = { console, Math, JSON, Array, Object, String, Number, Map, Set };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
const load = (rel) => vm.runInContext(readFileSync(new URL(rel, ROOT), 'utf8'), ctx, { filename: rel });
load('js/decks/registry.js');
const loaded = [];
for (const d of DECKS) {
  const rel = `js/decks/${d}.js`;
  if (!existsSync(new URL(rel, ROOT))) { if (!want.length || want.includes(d)) console.log(`-- ${d}: file missing`); continue; }
  try { load(rel); loaded.push(d); } catch (e) { console.log(`!! ${d}: file throws on load: ${e.message}`); process.exitCode = 1; }
}
const FORBID = /<script|<foreignObject|<image[\s>]|<text[\s>]|<tspan|@import|\son[a-z]+\s*=|href\s*=\s*["'](?!#)|url\(\s*['"]?(?!#)/i;

function balanced(svg) { // crude XML tag-balance check
  const re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g; const st = []; let m;
  const body = svg.replace(/<!--[\s\S]*?-->/g, '');
  while ((m = re.exec(body))) {
    if (m[4] === '/') continue;
    if (m[1]) { if (st.pop() !== m[2]) return `unbalanced </${m[2]}>`; } else st.push(m[2]);
  }
  if (st.length) return `unclosed <${st[st.length - 1]}>`;
  if (/[<>]/.test(body.replace(re, ''))) return 'stray < or >';
  return '';
}

function checkSvg(svg, viewBox, maxKB) {
  const errs = [], warns = [];
  if (typeof svg !== 'string') return { errs: ['svg not a string'], warns };
  if (!svg.startsWith('<svg')) errs.push('does not start with <svg');
  if (!svg.trim().endsWith('</svg>')) errs.push('does not end with </svg>');
  if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) errs.push('missing xmlns');
  if (!svg.includes(`viewBox="${viewBox}"`)) errs.push(`viewBox must be "${viewBox}"`);
  const f = svg.match(FORBID); if (f) errs.push('forbidden content: ' + f[0]);
  const b = balanced(svg); if (b) errs.push(b);
  if (/\bNaN\b|undefined/.test(svg)) errs.push('contains NaN/undefined');
  if (svg.length > maxKB * 1024) warns.push(`large: ${(svg.length / 1024).toFixed(1)} KB`);
  return { errs, warns };
}

let fail = false;
for (const deck of ctx.FM.decks.list) {
  if (want.length && !want.includes(deck.id)) continue;
  const errs = [], warns = [];
  for (const k of ['id', 'name', 'blurb', 'accent', 'faceBg']) if (typeof deck[k] !== 'string' || !deck[k]) errs.push('missing ' + k);
  if (typeof deck.fullBleed !== 'boolean') errs.push('fullBleed must be boolean');
  let faces = [], faces2 = [];
  try { faces = deck.build(); faces2 = deck.build(); } catch (e) { errs.push('build throws: ' + e.message); }
  if (!Array.isArray(faces)) { errs.push('build() must return an array'); faces = []; }
  if (faces.length < 54) errs.push(`only ${faces.length} faces (need >= 54)`);
  if (JSON.stringify(faces) !== JSON.stringify(faces2)) errs.push('build() is not deterministic');
  const keys = new Set(), arts = new Set(); let bytes = 0, max = 0;
  faces.forEach((f, i) => {
    const tag = `#${i} ${f && f.key}`;
    if (!f || typeof f.key !== 'string' || !f.key) { errs.push(tag + ': bad key'); return; }
    if (keys.has(f.key)) errs.push(tag + ': duplicate key'); keys.add(f.key);
    if (typeof f.label !== 'string' || !f.label) errs.push(tag + ': missing label');
    if (!!f.svg === !!f.emoji) errs.push(tag + ': needs exactly one of svg / emoji');
    const art = f.svg || f.emoji; if (arts.has(art)) errs.push(tag + ': duplicate art'); arts.add(art);
    if (f.svg) {
      const r = checkSvg(f.svg, '0 0 100 100', deck.id === 'vistas' ? 30 : 12);
      r.errs.forEach((e) => errs.push(tag + ': ' + e)); r.warns.forEach((w) => warns.push(tag + ': ' + w));
      bytes += f.svg.length; max = Math.max(max, f.svg.length);
    }
  });
  const n = faces.filter((f) => f && f.svg).length;
  console.log(`${errs.length ? '!!' : 'ok'} ${deck.id.padEnd(9)} ${String(faces.length).padStart(3)} faces  avg ${(bytes / Math.max(1, n) / 1024).toFixed(1)} KB  max ${(max / 1024).toFixed(1)} KB  ${errs.length} errors  ${warns.length} warnings`);
  errs.slice(0, 25).forEach((e) => console.log('   ERROR ' + e));
  warns.slice(0, 10).forEach((w) => console.log('   warn  ' + w));
  if (errs.length) fail = true;
}

if ((!want.length || want.includes('backs')) && existsSync(new URL('js/backs.js', ROOT))) {
  try {
    load('js/backs.js');
    const B = ctx.FM.backs, errs = [];
    if (!Array.isArray(B) || B.length !== 10) errs.push('FM.backs must be an array of exactly 10');
    const ids = new Set();
    (B || []).forEach((b, i) => {
      if (!b.id || ids.has(b.id)) errs.push(`back #${i}: missing/duplicate id`); ids.add(b.id);
      if (!b.name) errs.push(`back #${i}: missing name`);
      checkSvg(b.svg, '0 0 120 160', 16).errs.forEach((e) => errs.push(`back ${b.id}: ${e}`));
    });
    console.log(`${errs.length ? '!!' : 'ok'} backs     ${(B || []).length} styles  ${errs.length} errors`);
    errs.forEach((e) => console.log('   ERROR ' + e));
    if (errs.length) fail = true;
  } catch (e) { console.log('!! backs.js throws: ' + e.message); fail = true; }
}
if (fail) process.exitCode = 1;
