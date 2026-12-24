const $ = id => document.getElementById(id)
const bits=[0,1,2], modes=['X','Z'], labels=['Bit flip','Phase flip']
let mode='X', one=0, mask=2, stage=0, bench='X', data
const ket=(value)=>'|'+(mode==='X'?value:value?'−':'+')+'⟩'
const gateLabel=i=>'<em>'+modes[i]+'</em>'+labels[i]
function options(id,items,selected,choose){
 $(id).innerHTML=items.map((v,i)=>'<button aria-pressed="'+selected(i)+'">'+v+'</button>').join('')
 Array.from($(id).children).forEach((b,i)=>b.onclick=()=>{choose(i);$(id).children[i].focus({preventScroll:true})})
}
function setup(){
 stage=0
 options('mode',bits.slice(0,2).map(gateLabel),i=>mode===modes[i],i=>{mode=modes[i];setup()})
 options('input',[ket(0),ket(1)],i=>i===one,i=>{one=i;setup()})
 options('targets',bits.map(i=>'Q'+i),i=>!!(mask & 1<<i),i=>{mask^=1<<i;setup()})
 draw()
}
$('reset').onclick=()=>{mode='X';one=0;mask=2;setup()}
function jumpTo(panel, focusTarget){
 focusTarget.focus({preventScroll:true})
 panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
$('viewCircuit').onclick=()=>{
 $('diagram').open=true
 jumpTo($('diagram'),$('diagram').querySelector('summary'))
}
$('backToLab').onclick=()=>jumpTo($('lab'),$('viewCircuit'))
new ResizeObserver(()=>{
 const diagram=$('circuit')
 $('panHint').hidden=diagram.scrollWidth<=diagram.clientWidth
}).observe($('circuit'))
$('action').onclick=()=>{
 stage=(stage+1)%4
 draw()
 if(innerWidth<=900) document.querySelector('.display').scrollIntoView({block:'start'})
}
const line=(x,y,u,v,color='#96a9c2')=>`<path d="M${x} ${y}L${u} ${v}" stroke="${color}" stroke-width="2"/>`
const label=(x,y,v,size=16,color='#233755')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${v}</text>`
const svg=(w,h,body,alt)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}">${body}</svg>`
function orb(i,changed){
 const x=130+230*i, target=mask & 1<<i, bad=changed & 1<<i
 const c=bad?'#ff9956':stage===3?'#50ebbd':target?'#57edff':'#78adff'
 const d=bad?'#f45020':stage===3?'#009e91':target?'#008fdb':'#235cdc'
 return `<g transform="translate(${x},130)">
 <defs><radialGradient id="g${i}" cx=".33" cy=".2" r=".8"><stop stop-color="white"/><stop offset=".2" stop-color="${c}"/><stop offset=".66" stop-color="${d}"/><stop offset=".92" stop-color="#072658"/><stop offset="1" stop-color="${c}"/></radialGradient></defs>
 <ellipse cy="66" rx="77" ry="12" fill="${d}" opacity=".4" filter="url(#blur)"/>
 <ellipse cy="66" rx="67" ry="9" fill="none" stroke="${c}" opacity=".5"/>
 <g class="orb" style="animation-delay:-${i}s"><g class="pulse">
 <circle r="63" fill="${d}" opacity=".37" filter="url(#blur)"/>
 <circle r="47" fill="url(#g${i})" stroke="${c}" stroke-width="1.5"/>
 <g transform="rotate(-26)"><path d="M-45 -18C-105 -18 -77 23 0 23S105 -18 45 -18" fill="none" stroke="${c}" stroke-width="1.7"/><circle cx="58" cy="14" r="4" fill="white"/></g>
 ${label(0,6,ket(one ^ +!!bad),30,'white')}</g></g>
 ${label(0,107,'Q'+i,21,c)}
 ${target && !stage ? label(0,-86,'TARGET',15,c):bad?label(0,-86,'FLIPPED',15,c):''}</g>`
}
function metric(title,value,note){return '<div><span>'+title+'</span><b>'+value+'</b><small>'+note+'</small></div>'}
function draw(){
 const {out,syndrome:s}=data.trials[mode][8*one+mask]
 const q=['10','11','01'].indexOf(s), ok=out===one
 const changed=stage===0?0:stage===3?mask^(q<0?0:1<<q):mask
 const count=bits.filter(i=>mask&1<<i).length
 $('hint').textContent=count===1?'Select more than one to test the limit.':count?'Multiple faults can fool the decoder.':'No faults selected. Run a control test.'
 $('action').textContent=[count?'Inject error'+(count>1?'s':'')+'  →':'Run control  →','Check parity  →',q<0?'Decode output  →':'Correct Q'+q+'  →','Run again  ↻'][stage]
 $('basis').textContent=mode+' code  /  3 data + 2 helpers'
 $('status').textContent=['Encoded',count?'Fault injected':'Control','Measured',ok?'Recovered':'Failed'][stage]
 $('status').parentElement.className=changed?'fault':''
 $('headline').textContent=['One logical qubit, three data qubits',count?'The register has changed':'No fault injected',q<0?'Both pairs agree':'Syndrome '+s+' points to Q'+q,ok?'Input recovered':'Logical error remains'][stage]
 $('explain').textContent=['Use the setup controls or start with the default experiment.','Check neighboring pairs to locate a possible fault.',q<0?'The decoder will leave all three qubits unchanged.':'The decoder assumes only one qubit changed.',ok?'Decoded '+ket(out)+' matches the input. Try selecting two targets.':'Decoded '+ket(out)+' differs from '+ket(one)+'. Multiple faults fooled the checks.'][stage]
 $('timeline').innerHTML=['Encode','Inject','Detect','Recover'].map((v,i)=>`<span class="${stage===i?'current':stage>i?'done':''}"><b>${stage>i?'✓':i+1}</b>${v}</span>`).join('›')
 $('scene').innerHTML=svg(720,268,`<defs><filter id="blur" x="-100%" y="-200%" width="300%" height="500%"><feGaussianBlur stdDeviation="13"/></filter></defs>
 <path d="M130 130H590" stroke="#3968a2" stroke-width="2"/><path class="dash" d="M130 130H590" stroke="#80d8ff" stroke-dasharray="5 25" stroke-width="3"/>
 ${bits.map(i=>orb(i,changed)).join('')}
 ${stage>=2?[245,475].map((x,i)=>`<circle cx="${x}" cy="130" r="20" fill="#122549" stroke="#aac9ff"/>`+label(x,137,s[i],20,'white')).join(''):''}`,'Data qubits '+bits.map(i=>ket(one ^ +!!(changed&1<<i))).join(' '))
 $('metrics').innerHTML=metric('Parity check A',stage<2?'—':s[0]==1?'1 · Different':'0 · Same','Q0 compared with Q1')+metric('Parity check B',stage<2?'—':s[1]==1?'1 · Different':'0 · Same','Q1 compared with Q2')+metric('Syndrome',stage<2?'Pending':s,stage<2?'Awaiting parity checks':q<0?'No correction indicated':'Decoder target Q'+q)
 circuit(q)
}
function circuit(q){
 const y=i=>35+i*44
 const gate=(x,i,v,c='#155de0')=>`<rect x="${x-16}" y="${y(i)-16}" width="32" height="32" rx="6" fill="${c}"/>`+label(x,y(i)+5,v,16,'white')
 const cx=(x,i,j)=>line(x,y(i),x,y(j),'#1f3458')+`<circle cx="${x}" cy="${y(i)}" r="5" fill="#1f3458"/>`+gate(x,j,'⊕','#1f3458')
 let body=[0,1,2,3,4].map(i=>label(21,y(i)+5,i<3?'Q'+i:'A'+(i-3))+line(44,y(i),845,y(i))).join('')
 body+=cx(103,0,1)+cx(147,0,2)
 if(one)body+=gate(60,0,'X')
 for(const i of bits){
 if(mode==='Z')body+=gate(200,i,'H')+gate(295,i,'H')
 if(mask&1<<i)body+=gate(248,i,mode,'#d45517')
 }
 body+=cx(350,0,3)+cx(395,1,3)+cx(440,1,4)+cx(485,2,4)+gate(540,3,'M')+gate(540,4,'M')
 if(stage>=2 && q>=0)body+=gate(625,q,'X','#067861')
 body+=cx(704,0,2)+cx(749,0,1)+gate(816,0,'M')
 $('circuit').innerHTML=svg(865,272,body+['Encode','Noise','Parity','Recover','Decode'].map((v,i)=>label([112,248,436,625,757][i],256,v)).join(''),'Circuit schematic with two helper qubits')
 $('circuitNote').textContent='Circuit plan · ⊕ indicates a controlled X, orange gates inject faults, M measures. The conditional recovery gate appears after parity checks if needed. The last measurement reads the decoded bit.'
}
function benchmark(){
 options('benchMode',[gateLabel(0),gateLabel(1)],i=>bench===modes[i],i=>{bench=modes[i];benchmark()})
 const rows=data.sweep[bench], [p,u,r]=rows[$('noise').value/5], n=data.shots
 const pct=v=>(100*v/n).toFixed(2)+'%'
 $('rate').textContent=p+'%'
 $('stats').innerHTML=metric('Unprotected error',pct(u),u+' errors')+metric('Protected error',pct(r),r+' errors')+metric('Error reduction',((u-r)*100/n).toFixed(2)+' pp','Percentage points')
 const mobile=innerWidth<700,w=mobile?440:1000,x=v=>64+(w-96)*v/100,y=v=>255-230*v
 let body=''
 for(let i=0;i<=100;i+=25)body+=line(64,y(i/100),w-32,y(i/100),'#e4eaf3')+label(29,y(i/100)+5,i+'%')+label(x(i),281,i+'%')
 body+=line(x(p),20,x(p),255,'#8294af')
 for(const [j,c] of [[1,'#d96524'],[2,'#155ce2']]){
 const points=Array.from({length:101},(_,i)=>{let t=i/100;return x(i)+','+y(j===1?t:3*t*t-2*t*t*t)}).join(' ')
 body+=`<polyline points="${points}" fill="none" stroke="${c}" stroke-width="2.5"/>`
 for(const row of rows)body+=`<circle cx="${x(row[0])}" cy="${y(row[j]/n)}" r="${row[0]===p?7:4}" fill="${c}" stroke="white"><title>${row[0]}% noise · ${pct(row[j])} errors</title></circle>`
 }
 $('plot').innerHTML=svg(w,327,body+label(w/2,317,'Noise probability per qubit'),'Output error rate versus noise probability')
 $('finding').textContent='At '+p+'% noise, theory predicts '+(3*p*p/100-2*p**3/10000).toFixed(2)+'% protected error. '+(p===0||p===100||p===50?'Both theoretical rates coincide here.':p<50?'Two or more flips are less likely than a flip on one unprotected qubit.':'Two or more faults now happen often enough to make protection worse.')
}
$('noise').oninput=benchmark
$('export').onclick=()=>{
 const csv=['code,noise_percent,shots,unprotected_errors,protected_errors',...data.sweep[bench].map(([p,u,r])=>[bench,p,data.shots,u,r].join(','))].join('\n')
 const a=document.createElement('a');a.download='qshield-'+bench+'.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function route(){
 const key=['benchmark','guide'].includes(location.hash.slice(1))?location.hash.slice(1):'lab'
 document.querySelectorAll('section').forEach(el=>el.hidden=el.id!==key)
 document.querySelectorAll('nav a').forEach(el=>el.classList.toggle('active',el.hash==='#'+key))
 window.scrollTo(0,0)
}
fetch('results.json').then(r=>r.json()).then(result=>{data=result;setup();benchmark();route();onhashchange=route;onresize=benchmark}).catch(()=>{$('headline').textContent='Could not load the simulation data. Serve this folder over HTTP and reload.'})

