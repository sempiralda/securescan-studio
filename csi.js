/* Local experimental analysis only; input is normalized amplitude, not raw RF capture. */
(function(){
'use strict';
let dataset=null;
const el=id=>document.getElementById(id);
function validate(rows){
 if(!Array.isArray(rows)||rows.length<2||rows.length>5000)throw Error('Se requieren de 2 a 5.000 muestras.');
 let count=null,last=-Infinity;
 return rows.map((r,i)=>{
  if(!r||typeof r.timestamp_ms!=='number'||!Number.isFinite(r.timestamp_ms)||r.timestamp_ms<=last)throw Error('Tiempo inválido o no creciente en muestra '+(i+1));
  last=r.timestamp_ms;const a=r.amplitudes;
  if(!Array.isArray(a)||a.length<1||a.length>128||a.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1e9))throw Error('Amplitud inválida en muestra '+(i+1));
  if(count===null)count=a.length;if(a.length!==count)throw Error('Las subportadoras deben tener longitud constante.');
  return {timestamp_ms:r.timestamp_ms,amplitudes:[...a]};
 });
}
function parseCSV(text){
 const lines=text.trim().split(/\r?\n/);const header=lines.shift().split(',').map(s=>s.trim());
 if(header[0]!=='timestamp_ms'||header.length<2||header.length>129||header.slice(1).some((s,i)=>s!=='sc_'+i))throw Error('Cabecera esperada: timestamp_ms,sc_0,sc_1,...');
 return lines.map(line=>{const cells=line.split(',').map(s=>s.trim());if(cells.length!==header.length||cells.some(s=>s===''))throw Error('Fila CSV incompleta.');const n=cells.map(Number);return {timestamp_ms:n[0],amplitudes:n.slice(1)}});
}
function seed(){let x=20261228;function rand(){x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}return Array.from({length:240},(_,i)=>({timestamp_ms:i*50,amplitudes:Array.from({length:16},(_,j)=>Math.max(0,20+j*.7+Math.sin(i*.08+j*.3)*2+(i>90&&i<150?Math.sin(i*.8+j)*3:0)+(rand()-.5)*1.3))}));}
function stats(samples){const cols=samples[0].amplitudes.length;let sum=0;for(let j=0;j<cols;j++){const mean=samples.reduce((n,r)=>n+r.amplitudes[j],0)/samples.length;sum+=Math.sqrt(samples.reduce((n,r)=>n+(r.amplitudes[j]-mean)**2,0)/samples.length)}return sum/cols;}
function setData(rows,source){dataset={samples:validate(rows),source};el('csiSource').textContent=source;el('csiCount').textContent=dataset.samples.length;el('csiChannels').textContent=dataset.samples[0].amplitudes.length;el('csiVariation').textContent=stats(dataset.samples).toFixed(2)+' u.a.';el('csiChannel').replaceChildren();dataset.samples[0].amplitudes.forEach((v,i)=>el('csiChannel').add(new Option('Subportadora '+i,i)));el('csiError').textContent='';drawPlot();}
function drawPlot(){if(!dataset||!el('wifiLab').open)return;const canvas=el('csiPlot'),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio,2);canvas.width=w*d;canvas.height=h*d;const c=canvas.getContext('2d');c.scale(d,d);c.fillStyle='#0c1521';c.fillRect(0,0,w,h);const idx=Number(el('csiChannel').value),samples=dataset.samples,max=Math.max(...samples.map(r=>r.amplitudes[idx])),min=Math.min(...samples.map(r=>r.amplitudes[idx])),range=max-min||1,t0=samples[0].timestamp_ms,t1=samples.at(-1).timestamp_ms;const left=48,top=18,right=w-12,bottom=h-28; c.font='11px system-ui';c.fillStyle='#aac1d0';c.strokeStyle='#263a4d';for(let i=0;i<5;i++){let y=top+(bottom-top)*i/4;c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.stroke();c.fillText((max-(range*i/4)).toFixed(1),5,y+4)}c.beginPath();samples.forEach((r,i)=>{const x=left+(right-left)*(r.timestamp_ms-t0)/(t1-t0),y=top+(bottom-top)*(max-r.amplitudes[idx])/range;i?c.lineTo(x,y):c.moveTo(x,y)});c.strokeStyle='#64f7d0';c.lineWidth=1.5;c.stroke();c.fillText('0 ms',left,bottom+19);c.textAlign='right';c.fillText(Math.round(t1-t0)+' ms',right,bottom+19);}
el('labOpen').onclick=()=>{el('wifiLab').showModal();requestAnimationFrame(drawPlot)};el('labClose').onclick=()=>el('wifiLab').close();
el('synth').onclick=()=>setData(seed(),'DATOS SINTÉTICOS · GENERADOS PARA DEMOSTRACIÓN');
el('csiChannel').onchange=drawPlot;
el('csiImport').onclick=()=>el('csiFile').click();
el('csiFile').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>8e6)throw Error('Archivo demasiado grande (máximo 8 MB).');const raw=await f.text();let data;if(f.name.toLowerCase().endsWith('.json')){const parsed=JSON.parse(raw);data=parsed.samples;setData(data,parsed.origin==='synthetic'?'DATOS SINTÉTICOS IMPORTADOS':'DATOS IMPORTADOS · procedencia no verificada');}else setData(parseCSV(raw),'DATOS IMPORTADOS · procedencia no verificada');}catch(err){el('csiError').textContent='No se ha importado: '+err.message;}finally{e.target.value=''}};
el('csiExport').onclick=()=>{if(!dataset){el('csiError').textContent='Genera o importa datos primero.';return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({origin:dataset.source.includes('SINTÉTICOS')?'synthetic':'imported-unverified',samples:dataset.samples},null,2)],{type:'application/json'}));a.download='securescan-csi.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
window.addEventListener('resize',drawPlot);
})();
