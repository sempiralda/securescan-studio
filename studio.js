/* Commercial workflow, spatial editing and deterministic demonstration. */
const templates={
 flat:[['Salón',5,4,2,0,0],['Dormitorio',4,4,1,5,0],['Entrada',3,2,1,0,4],['Cocina',3,3,1,3,4],['Baño',3,3,0,6,4]],
 studio:[['Salón',5,4,2,0,0],['Cocina',3,3,1,5,0],['Baño',3,2,0,5,3],['Entrada',3,2,1,0,4]],
 house:[['Salón',6,5,2,0,0],['Cocina',4,5,1,6,0],['Dormitorio',4,4,1,0,5],['Dormitorio',4,4,1,4,5],['Baño',2,4,0,8,5],['Garaje',5,4,1,10,0]]
};
function templateLoad(key){if(rooms.length&&!confirm('¿Sustituir el modelo actual? Exporta antes si quieres conservarlo.'))return;rooms=templates[key].map(([name,w,d,access,x,y])=>({name,w,d,access,x,y,contact:0,motion:false}));selected=0;baseline=0;$('project').value=$('template').selectedOptions[0].textContent;update();}
$('demo').onclick=()=>templateLoad($('template').value);
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>document.querySelector('.'+b.dataset.jump).scrollIntoView({behavior:'smooth',block:'start'}));
$('jumpDemo').onclick=()=>$('demonstration').scrollIntoView({behavior:'smooth',block:'start'});
let simTimer=null,simRun=0;
function resetSim(){clearTimeout(simTimer);simRun++;$('timeline').replaceChildren();$('demoState').textContent='Preparado';$('simBadge').hidden=true;document.body.classList.remove('simulating');}
$('stopSim').onclick=resetSim;
$('simulate').onclick=()=>{
 resetSim();let token=simRun;const r=rooms[Number($('scenarioRoom').value)],kind=$('scenario').value,armed=$('armed').checked;
 if(!r){$('demoState').textContent='Añade una estancia';return;}
 selected=Number($('scenarioRoom').value);update();$('simBadge').hidden=false;document.body.classList.add('simulating');
 const steps=[['Inicio', 'Situación virtual: '+$('scenario').selectedOptions[0].textContent+' · '+r.name]];
 if(!armed)steps.push(['Sistema desactivado','No se representa una respuesta de alarma.']);
 else if(kind==='normal')steps.push(['Preparación','Revisar el catálogo y confirmar los equipos instalados.']);
 else if(kind==='communication')steps.push(['Incidencia simulada','El sistema conceptual identifica una incidencia de comunicación.'],['Continuidad','Si existe una vía alternativa disponible y configurada, se evalúa su uso.'],['Gestión','La gestión real depende del equipo y del protocolo contratado.']);
 else if((kind==='opening'&&r.contact>0)||(kind==='motion'&&r.motion))steps.push(['Detección','Un dispositivo virtual de la propuesta genera un evento.'],['Verificación','Se representa la evaluación del evento según capacidades configuradas.'],['Comunicación y gestión','El sistema puede transmitir el evento y aplicar el protocolo correspondiente.']);
 else steps.push(['Revisión de propuesta','No hay una medida virtual de este tipo en la estancia. Revisar la configuración con el instalador.']);
 let i=0;function next(){if(token!==simRun)return;if(i>=steps.length){$('demoState').textContent='Finalizada';document.body.classList.remove('simulating');return}const [title,desc]=steps[i++];const item=document.createElement('div');item.className='event';const strong=document.createElement('strong');strong.textContent=title;const sub=document.createElement('small');sub.textContent=desc;item.append(strong,sub);$('timeline').append(item);$('demoState').textContent=title;simTimer=setTimeout(next,950)}next();
};
const oldUpdate=update;
update=function(){
 oldUpdate();
 $('areaMetric').textContent=Math.round(rooms.reduce((s,r)=>s+r.w*r.d,0))+' m²';
 $('deviceMetric').textContent=rooms.reduce((s,r)=>s+r.contact+Number(r.motion),0)+' dispositivos';
 const sr=$('scenarioRoom'),prev=sr.value;sr.replaceChildren();rooms.forEach((r,i)=>{const o=new Option(r.name,i);sr.add(o)});if(rooms[Number(prev)]&&prev!=='')sr.value=prev;else if(selected>=0)sr.value=selected;
 const e=$('spatialEdit'),r=rooms[selected];e.replaceChildren();if(!r)return;
 const pos=layout()[selected];e.innerHTML='<h2>Geometría</h2><div class="scenario-grid"><label>Ancho (m)<input id="editW" type="number" min="2" max="12" step=".1"></label><label>Fondo (m)<input id="editD" type="number" min="2" max="12" step=".1"></label><label>Posición X (m)<input id="editX" type="number" min="0" max="40" step=".25"></label><label>Posición Y (m)<input id="editY" type="number" min="0" max="40" step=".25"></label></div><button id="applyGeometry" class="wide">Aplicar geometría</button><small id="geoWarning"></small>';
 const vals=[r.w,r.d,pos.x,pos.y];['editW','editD','editX','editY'].forEach((id,i)=>$(id).value=vals[i]);
 $('applyGeometry').onclick=()=>{const [w,d,x,y]=['editW','editD','editX','editY'].map(id=>Number($(id).value));if(![w,d,x,y].every(Number.isFinite)||w<2||w>12||d<2||d>12||x<0||x>40||y<0||y>40){$('geoWarning').textContent='Revisa las dimensiones y coordenadas.';return;}if(layout().some((a,i)=>i!==selected&&x<a.x+a.w-.001&&x+w>a.x+.001&&y<a.y+a.d-.001&&y+d>a.y+.001)){$('geoWarning').textContent='Las estancias se solapan. Ajusta la posición.';return;}Object.assign(r,{w,d,x,y});update();};
};
const oldPrices=prices;
const ids=['offerType','premium','extraInitial','extraMonthly','term'];
function commercial(){return Object.fromEntries(ids.map(id=>[id,id==='premium'?$(id).checked:$(id).value]));}
function restoreOffer(obj){if(!obj||typeof obj!=='object')return;for(const id of ids){if(!(id in obj))continue;if(id==='premium')$(id).checked=obj[id]===true;else if(id==='offerType')$(id).value=obj[id]==='biz'?'biz':'res';else $(id).value=Math.max(0,Number(obj[id])||0)}}
try{restoreOffer(JSON.parse(localStorage.getItem('securevisionOffer')))}catch{}
prices=function(){oldPrices();const val=id=>Math.max(0,Number($(id).value)||0),extra=$('premium').checked,initial=Math.max(0,val('base')+val('install')+(extra?val('extraInitial'):0)-val('discount')),monthly=val('monthly')+(extra?val('extraMonthly'):0);$('extraFields').hidden=!extra;$('total').textContent=money(initial);$('month').textContent=money(monthly);$('commitment').textContent=money(initial+monthly*Math.min(60,val('term')));$('taxNote').textContent=$('offerType').value==='biz'?'Importes ilustrativos de negocio, sin IVA.':'Importes ilustrativos de residencial; confirmar impuestos.';$('clientSummary').textContent=rooms.length+' estancias · '+$('score').textContent+' de necesidades declaradas cubiertas · '+money(initial)+' inicial · '+money(monthly)+'/mes · '+$('term').value+' meses. Propuesta no vinculante; '+$('taxNote').textContent;try{localStorage.setItem('securevisionOffer',JSON.stringify(commercial()))}catch{}};
ids.forEach(id=>$(id).onchange=prices);
$('offerType').onchange=()=>{const biz=$('offerType').value==='biz';$('monthly').value=biz?46.8:53.8;$('term').value=biz?36:24;prices();save();};
const legacyImport=$('importFile').onchange;
$('importFile').onchange=async e=>{const f=e.target.files[0];let offer;try{if(f&&f.size<1e6)offer=JSON.parse(await f.text()).offer}catch{};const before=rooms;await legacyImport(e);if(rooms!==before&&offer){restoreOffer(offer);prices();}};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({version:5,baseline,project:$('project').value,rooms,prices:['base','install','monthly','discount'].map(id=>$(id).value),offer:commercial()},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='securescan-vision3d.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('present').addEventListener('click',()=>{if(document.body.classList.contains('presentation'))$('demonstration').scrollIntoView({block:'nearest'});});
update();
