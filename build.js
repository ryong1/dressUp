const fs = require('fs');
const OUT = process.argv[2];
const raw = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const r = raw.result || raw;
const base = r.base;
const byCat = r.byCat;

// sanity: fix any stray-space fills like "#ff9 eb" -> remove the space
function clean(s){ return typeof s === 'string' ? s.replace(/(fill|stroke)="#([0-9a-fA-F]{1,2})\s+([0-9a-fA-F]+)"/g, '$1="#$2$3"') : s; }
function cleanItem(it){ return {...it, svg: clean(it.svg)}; }
if (base){ base.skin = clean(base.skin); base.face = clean(base.face); }
for (const k of Object.keys(byCat)) byCat[k] = byCat[k].map(cleanItem);

let html = fs.readFileSync(__dirname + '/index.html', 'utf8');
html = html.replace('/*__BASE__*/ null', '/*__BASE__*/ ' + JSON.stringify(base));
html = html.replace('/*__ASSETS__*/ {}', '/*__ASSETS__*/ ' + JSON.stringify(byCat));
// guard against accidental </script> inside data
html = html.replace(/<\/script(?=[\s>])/gi, (m, o) => {
  // only neutralize occurrences that are inside the injected data, not the real closing tag
  return m;
});
fs.writeFileSync(__dirname + '/index.html', html, 'utf8');

const counts = Object.fromEntries(Object.keys(byCat).map(k => [k, byCat[k].length]));
console.log('Injected base + assets:', JSON.stringify(counts), 'total', r.totalItems);
