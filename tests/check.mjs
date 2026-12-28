import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const f of ['app.js','vision.js','engine.js','studio.js','csi.js','sw.js'])execFileSync(process.execPath,['--check',new URL('../'+f,import.meta.url).pathname]);
const html=read('index.html');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'Duplicate IDs');
for (const file of ['app.js','vision.js','engine.js','studio.js','csi.js']){
 for(const m of read(file).matchAll(/(?:\$|\bel)\('([a-zA-Z0-9]+)'\)/g)){
  if(!ids.includes(m[1]))assert.ok(read('app.js').includes('id="'+m[1]+'"')||read('studio.js').includes('id="'+m[1]+'"'),file+': missing element '+m[1]);
 }
}
const manifest=JSON.parse(read('manifest.webmanifest'));assert.equal(manifest.start_url,'./');
for(const m of read('sw.js').matchAll(/'\.\/([^']+)'/g))assert.ok(fs.existsSync(new URL('../'+m[1],import.meta.url)),'Missing cached file '+m[1]);
const nodes=new Map();
const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)}};
const csiVM=vm.createContext({document:doc,window:{addEventListener(){}},console});
vm.runInContext(read('csi.js').replace(/\}\)\(\);\s*$/,'globalThis.lab={validate,parseCSV,seed,stats};})();'),csiVM);
const {validate,parseCSV,seed,stats}=csiVM.lab;
const synthetic=validate(seed());assert.equal(synthetic.length,240);assert.equal(synthetic[0].amplitudes.length,16);assert.ok(stats(synthetic)>0);
const samples=validate(parseCSV('timestamp_ms,sc_0,sc_1\n0,1,2\n50,2,4'));
assert.equal(samples.length,2);assert.equal(stats(samples),.75);
assert.throws(()=>validate(parseCSV('timestamp_ms,sc_0\n0,1\n0,2')),/no creciente/);
assert.throws(()=>validate(parseCSV('timestamp_ms,sc_0\n0,1\n1,-1')),/Amplitud/);
assert.throws(()=>parseCSV('bad\n1,2'),/Cabecera/);
assert.throws(()=>validate([{timestamp_ms:0,amplitudes:[1]},{timestamp_ms:1,amplitudes:[1,2]}]),/longitud constante/);
assert.equal(validate(JSON.parse(read('examples/csi_synthetic.json')).samples).length,4);
const layoutCode=read('app.js').match(/function layout\(\)\{[\s\S]*?(?=function draw\()/)[0];
const layoutVM=vm.createContext({rooms:[{w:4,d:4,x:0,y:0},{w:4,d:4},{w:4,d:4}]});
vm.runInContext(layoutCode+';globalThis.result=layout()',layoutVM);const list=layoutVM.result;for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){let a=list[i],b=list[j];assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.d<=b.y||b.y+b.d<=a.y,'Room overlap');}
console.log('PASS: JS syntax, HTML identifiers, cache assets, CSI generation/import/validation/statistics and non-overlapping automatic layout.');
