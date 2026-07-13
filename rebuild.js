const fs = require('fs');
const DIR = __dirname;

function loadJSON(p){
  let t = fs.readFileSync(p,'utf8').trim();
  t = t.replace(/^```(json)?/i,'').replace(/```$/,'').trim();
  return JSON.parse(t);
}
function clean(s){
  if(typeof s!=='string') return s;
  return s
    .replace(/<\/svg>/gi,'')
    .replace(/<\/path>/gi,'')
    // fix stray space inside hex color like #ff9 eb -> #ff9eb
    .replace(/(fill|stroke)=(["'])#([0-9a-fA-F]{1,2})\s+([0-9a-fA-F]+)\2/g,'$1=$2#$3$4$2');
}
function cleanItems(items){ return items.map(it=>{ const o={id:it.id,name:it.name,svg:clean(it.svg)}; if(it.group) o.group=it.group; return o; }); }

// base body + underwear (posed fashion figure) from raw/base.json
const bj = loadJSON(DIR+'/raw/base.json');
const base = { skin: clean(bj.skin), bra: clean(bj.bra||''), panty: clean(bj.panty||'') };
// soft cute makeup face from raw/face.json
const fj = loadJSON(DIR+'/raw/face.json');
base.face = clean(fj.face || '');

const order = ['hair','top','bottom','dress','outer','stocking','shoes','hat','accessory','bag'];
const byCat = {};
for(const c of order){
  byCat[c] = cleanItems(loadJSON(DIR+'/raw/'+c+'.json').items);
}

// backgrounds: the real reference photo (base64-embedded so PNG export works) + generated gyaru set
const b64 = fs.readFileSync(DIR+'/background.jpg').toString('base64');
const realBg = {
  id: 'background-pink-leopard-photo',
  name: '핑크 레오파드 (실사)',
  svg: "<image href='data:image/jpeg;base64,"+b64+"' xlink:href='data:image/jpeg;base64,"+b64+"' x='0' y='0' width='300' height='500' preserveAspectRatio='xMidYMid slice'/>"
};
const genBg = cleanItems(loadJSON(DIR+'/raw/background.json').items);
byCat.background = [realBg, ...genBg];

// persist merged assets.json for the record
fs.writeFileSync(DIR+'/assets.json', JSON.stringify({base, byCat}, null, 2), 'utf8');

// inject into index.html by replacing the two assignment lines
let html = fs.readFileSync(DIR+'/index.html','utf8');
html = html.replace(/^const BASE = .*$/m, 'const BASE = '+JSON.stringify(base)+';');
html = html.replace(/^const ASSETS = .*$/m, 'const ASSETS = '+JSON.stringify(byCat)+';');
fs.writeFileSync(DIR+'/index.html', html, 'utf8');

const counts = Object.fromEntries(order.concat('background').map(k=>[k,(byCat[k]||[]).length]));
const total = Object.values(counts).reduce((a,b)=>a+b,0);
console.log('rebuilt index.html ·', JSON.stringify(counts), '· total', total);
