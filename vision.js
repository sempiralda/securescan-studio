// Enhanced architectural renderer, using depth-sorted projected geometry.
let night=false, cinematic=false, frame=0;
function draw(){
 const rect=cv.getBoundingClientRect(),D=Math.min(devicePixelRatio||1,2),W=rect.width,H=rect.height;if(!W||!H)return;
 cv.width=W*D;cv.height=H*D;ctx.setTransform(D,0,0,D,0,0);
 const L=layout(),mx=Math.max(1,...L.map(r=>r.x+r.w)),my=Math.max(1,...L.map(r=>r.y+r.d));
 const s=Math.min(W/(mx+my+2),H/(mx+my+3))*1.65*zoom;
 const P=(x,y,z=0)=>[W/2+((x-mx/2)*Math.cos(angle)-(y-my/2)*Math.sin(angle))*s,H*.53+((x-mx/2)*Math.sin(angle)+(y-my/2)*Math.cos(angle))*s*tilt-z*s];
 const bg=ctx.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.75);bg.addColorStop(0,night?'#152b39':'#243b4b');bg.addColorStop(1,'#080e17');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 function face(p,c,stroke){ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke()}}
 function line(a,b,c){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=c;ctx.lineWidth=.6;ctx.stroke()}
 for(let i=-5;i<Math.max(mx,my)+6;i++){line(P(i,-5,-.35),P(i,my+5,-.35),'#5a9aab18');line(P(-5,i,-.35),P(mx+5,i,-.35),'#5a9aab18')}
 const objects=[];function box(x,y,w,d,z,h,c){objects.push({x,y,w,d,z,h,c,depth:P(x+w/2,y+d/2)[1]})}
 function renderBox(o){let {x,y,w,d,z,h,c}=o;let a=P(x,y,z),b=P(x+w,y,z),cc=P(x+w,y+d,z),dd=P(x,y+d,z),A=P(x,y,z+h),B=P(x+w,y,z+h),C=P(x+w,y+d,z+h),E=P(x,y+d,z+h);let sides=[[a,b,B,A,.65],[b,cc,C,B,.78],[cc,dd,E,C,.56],[dd,a,A,E,.85]];sides.sort((u,v)=>(u[0][1]+u[1][1])-(v[0][1]+v[1][1]));for(let f of sides){face(f.slice(0,4),shade(c,f[4]),'#101a2430')}face([A,B,C,E],shade(c,night?.7:1),'#ffffff16')}
 function shade(c,k){let n=parseInt(c.slice(1),16);return `rgb(${[n>>16,(n>>8)&255,n&255].map(v=>Math.round(v*k)).join(',')})`}
 polys=[];for(const [i,r] of L.entries()){let {x,y,w,d}=r;let q=(a,b,z=0)=>P(x+a,y+b,z);let p=[q(0,0),q(w,0),q(w,d),q(0,d)];polys.push({i,p});face([q(0,0,-.3),q(w,0,-.3),q(w,d,-.3),q(0,d,-.3)],'#101923');face([q(0,d,-.3),q(w,d,-.3),q(w,d),q(0,d)],'#53616a');face([q(w,0,-.3),q(w,d,-.3),q(w,d),q(w,0)],'#344653');face(p,night?'#46515b':r.name==='Cocina'||r.name==='Baño'?'#aab5b7':'#b49a7e',i===selected?'#57f2ce':'#82929a');for(let t=.25;t<w;t+=.25)line(q(t,0,.01),q(t,d,.01),'#283a4230');for(let t=.7;t<d;t+=.7)line(q(0,t,.01),q(w,t,.01),'#283a4220');
 const B=(a,b,ww,dd,z,h,c)=>box(x+a,y+b,ww,dd,z,h,c);const wall='#c7d0d1';B(0,0,w,.10,0,.85,wall);B(0,0,.10,d,0,.85,wall);B(w-.1,0,.1,d,0,.20,wall);B(0,d-.1,w,.1,0,.20,wall);
 if(r.name==='Salón'){B(.3,.3,w*.55,.75,0,.35,'#c7c3b9');B(.3,.3,w*.55,.18,.35,.32,'#ded9ce');B(.3,.3,.16,.75,.35,.22,'#ded9ce');B(w*.45,d*.48,w*.32,d*.22,0,.035,'#788d8d');B(w*.48,d*.52,w*.24,.48,.035,.28,'#8a6547');B(w*.25,d-.48,w*.5,.3,0,.35,'#56646a');B(w*.38,d-.38,w*.24,.08,.35,.45,'#172a35')}
 else if(r.name==='Dormitorio'){B(.3,.3,w*.55,d*.57,0,.28,'#8c7664');B(.35,.35,w*.52,d*.53,.28,.17,'#e1e3df');B(.4,.42,w*.22,.38,.45,.08,'#f3f1e8');B(.45+w*.22,.42,w*.22,.38,.45,.08,'#f3f1e8');B(.35,.85,w*.52,d*.34,.45,.045,'#6d8d99');B(w-.6,.25,.4,d*.6,0,1.15,'#a18b72')}
 else if(r.name==='Cocina'){B(.15,.15,w-.3,.55,0,.65,'#a8b8b8');B(.15,.15,w-.3,.55,.65,.07,'#e1e3dc');B(.2,.8,.55,d*.45,0,.65,'#829a9c');B(.2,.8,.55,d*.45,.65,.07,'#e1e3dc');B(w-.8,.2,.6,.6,.72,.035,'#293943')}
 else if(r.name==='Baño'){B(.25,.25,w*.6,.65,0,.42,'#e2e8e5');B(w-.65,d-.8,.42,.55,0,.4,'#e2e8e5')}
 else {B(.2,.25,.45,d*.4,0,.65,'#8b7967')}
 if(show&&r.motion){let pts=[q(.18,.18,.025)];for(let j=0;j<=32;j++){let t=j*Math.PI/64;pts.push(q(Math.min(w-.1,.18+Math.cos(t)*w),Math.min(d-.1,.18+Math.sin(t)*d),.025))}face(pts,'#1cf3bd35','#50ffd088')}
 for(let k=0;k<r.access;k++){let a=w*(k+1)/(r.access+1);B(a-.09,d-.16,.18,.12,.20,.20,k<r.contact?'#53f5c5':'#e5a65f')}
 if(r.motion){B(.12,.12,.18,.18,.85,.23,'#e9f4f4')}
 }
 objects.sort((a,b)=>a.depth-b.depth).forEach(renderBox);
 for(const [i,r] of L.entries()){let q=P(r.x+r.w/2,r.y+r.d/2,1.25);ctx.font='600 11px system-ui';let label=r.name+' · '+(r.w*r.d).toFixed(0)+' m²';let tw=ctx.measureText(label).width;ctx.fillStyle='#0a1525e8';ctx.beginPath();ctx.roundRect(q[0]-tw/2-9,q[1]-12,tw+18,24,7);ctx.fill();ctx.fillStyle=i===selected?'#64f8d2':'#e6f1f5';ctx.textAlign='center';ctx.fillText(label,q[0],q[1]+4);if(r.motion&&show){let a=P(r.x+.21,r.y+.21,1.15);ctx.shadowBlur=15;ctx.shadowColor='#36ffc7';ctx.fillStyle='#64ffce';ctx.beginPath();ctx.arc(...a,4,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}}
 ctx.textAlign='left';ctx.font='10px system-ui';ctx.fillStyle='#8baab9';ctx.fillText('SECURESCAN / MODELO ARQUITECTÓNICO',15,22);ctx.fillText('SIMULACIÓN ORIENTATIVA · NO CERTIFICADA',15,H-15);
}
function animate(){if(!cinematic)return;angle+=.004;if($('webgl').hidden)draw();frame=requestAnimationFrame(animate)}
$('night').onclick=()=>{night=!night;$('night').textContent=night?'☀ Día':'☾ Noche';draw()};$('cinema').onclick=()=>{cinematic=!cinematic;$('cinema').textContent=cinematic?'Pausar recorrido':'▶ Recorrido';if(cinematic)animate();else cancelAnimationFrame(frame)};
