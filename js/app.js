'use strict';
const $=id=>document.getElementById(id),key='ice-fleet-v3',roleWeights={
  'Minero':1,
  'Vigilante':.4,
  'Combate (ratas)':.6,
  'Combate (PvP)':.9,
  'Recolector / Miasmos':.4,
  'Porpoise':1.2,
  'Porpoise (Core II)':1.35,
  'Orca':2,
  'Orca (Industrial Core)':2.5,
  'Rorqual':3,
  'Rorqual (Industrial Core)':3.75,
  'Otro':1
},roles=Object.keys(roleWeights),weight=r=>roleWeights[r]??1;
const types=['Clear Icicle',
'Enriched Clear Icicle',
'White Glaze',
'Pristine White Glaze',
'Blue Ice',
'Thick Blue Ice',
'Glacial Mass',
'Smooth Glacial Mass',
'Glare Crust',
'Dark Glitter',
'Gelidus',
'Krystallos'];
const num=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0, qty=v=>Math.min(1e12,Math.floor(num(v))),fmt=v=>v.toLocaleString('es-CO',{
  maximumFractionDigits:2
});
const pilot=(name,role='Minero')=>({
  name,
  role,
  w:weight(role),
  acc:0,
  start:null,
  first:null,
  status:'ready'
});
const item=name=>({
  name,
  raw:0,
  rp:0,
  compressed:0,
  cp:0
});
const defaults=()=>({
  title:'',
  operationDate:'',
  operationStartTime:'',
  startedAt:null,
  finished:null,
  pilots:[pilot('Example minner'),
  pilot('Example eyes',
  'Vigilante'),
  pilot('Example combat',
  'Combate (PvP)'),
  pilot('Example booster',
  'Porpoise')],
  inventory:types.map(item)
});
let state=defaults();
try{
  const old=JSON.parse(localStorage.getItem(key));
  if(old&&Array.isArray(old.pilots)&&Array.isArray(old.inventory))state=old;
  else{
    const v=JSON.parse(localStorage.getItem('ice-fleet-v1'));
    if(v&&Array.isArray(v.pilots)){
      state.pilots=v.pilots.map(p=>({
        ...pilot(p.name,
        p.role),
        w:num(p.w),
        acc:Number.isFinite(p.start)?(Number.isFinite(p.end)?Math.max(0,
        p.end-p.start):0):(num(p.h)*60+num(p.m))*60000,
        start:Number.isFinite(p.start)&&!Number.isFinite(p.end)?p.start:null,
        first:Number.isFinite(p.start)?p.start:null,
        status:Number.isFinite(p.start)?(Number.isFinite(p.end)?'paused':'running'):'ready'
      }));
      state.legacy={
        total:v.total,
        price:v.price
      }
    }
  }
}
catch(e){
}
if(typeof state.title!=='string')state.title='';
if(typeof state.operationDate!=='string')state.operationDate='';
if(typeof state.operationStartTime!=='string')state.operationStartTime='';
if(!Number.isFinite(state.startedAt)){
  const starts=state.pilots.map(p=>p.first).filter(Number.isFinite);
  state.startedAt=starts.length?Math.min(...starts):null
}
if(state.startedAt!==null){
  const startParts=localParts(state.startedAt);
  if(!state.operationDate)state.operationDate=startParts.date;
  if(!state.operationStartTime)state.operationStartTime=startParts.time
}
function save(){
  try{
    localStorage.setItem(key,
    JSON.stringify(state))
  }
  catch(e){
    $('status').textContent='No se pudo guardar en este navegador.'
  }
}
function el(tag,text,cls){
  const x=document.createElement(tag);
  if(text!==undefined)x.textContent=text;
  if(cls)x.className=cls;
  return x
}
function localParts(ms){
  const d=new Date(ms);
  const v=new Date(ms-d.getTimezoneOffset()*60000).toISOString();
  return {
    date:v.slice(0,10),
    time:v.slice(11,19)
  }
}
function ensureOperationClock(){
  const parts=localParts(Date.now());
  if(!state.operationDate)state.operationDate=parts.date;
  if(!state.operationStartTime)state.operationStartTime=parts.time
}
function normalizedTime(v){
  return v.length===5?v+':00':v
}
function validClockTime(v){
  return /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(v)
}
function manualStartTimestamp(time){
  if(!validClockTime(time))return NaN;
  ensureOperationClock();
  const selected=normalizedTime(time),
  base=normalizedTime(state.operationStartTime),
  dayOffset=selected<base?86400000:0;
  return new Date(state.operationDate+'T'+selected).getTime()+dayOffset
}
function operationDay(ms){
  if(!Number.isFinite(ms))return '';
  ensureOperationClock();
  const base=new Date(state.operationDate+'T00:00:00').getTime(),
  current=new Date(ms),
  currentDay=new Date(current.getFullYear(),current.getMonth(),current.getDate()).getTime();
  return 'Día '+(Math.round((currentDay-base)/86400000)+1)
}
function duration(p,now=Date.now()){
  return num(p.acc)+(p.status==='running'&&Number.isFinite(p.start)?Math.max(0,
  now-p.start):0)
}
function elapsed(ms){
  const s=Math.floor(ms/1000);
  return [Math.floor(s/3600),
  Math.floor(s/60)%60,
  s%60].map(v=>String(v).padStart(2,
  '0')).join(':')
}
function pause(p,now=Date.now(),status='paused'){
  p.acc=duration(p,
  now);
  p.start=null;
  p.status=status
}
function resume(p,t=Date.now()){
  if(state.finished!==null||p.status==='running')return;
  p.start=t;
  if(p.first===null)p.first=t;
  p.status='running'
}
function input(type,value,fn,disabled=false){
  const x=el('input');
  x.type=type;
  x.value=value;
  x.disabled=disabled;
  if(type==='number'){
    x.min=0;
    x.step='any'
  }
  x.oninput=()=>fn(x.value);
  return x
}
function numberStepper(value,fn,disabled=false,step=.05){
  const wrap=el('div',undefined,'number-stepper'),
  x=input('number',value,fn,disabled),
  controls=el('div',undefined,'stepper-controls');
  x.className='stepper-input';
  x.step=step;
  const adjust=delta=>{
    const next=Math.max(0,Math.round((num(x.value)+delta)*100)/100);
    x.value=next;
    fn(x.value)
  };
  button(controls,'',()=>adjust(step),disabled,'stepper-button stepper-up');
  button(controls,'',()=>adjust(-step),disabled,'stepper-button stepper-down');
  wrap.append(x,controls);
  wrap.input=x;
  return wrap
}
function cell(tr,node){
  const td=el('td');
  td.append(node);
  tr.append(td);
  return td
}
function button(parent,label,fn,disabled=false,cls='compact'){
  const b=el('button',
  label,
  cls);
  b.type='button';
  b.disabled=disabled;
  b.onclick=fn;
  parent.append(b);
  return b
}
// Pilot interface and inventory table
function render(){
  const locked=state.finished!==null;
  ensureOperationClock();
  $('finish').disabled=locked;
  $('opTitle').value=state.title||'';
  $('opTitle').disabled=locked||state.startedAt!==null;
  $('opDate').value=state.operationDate;
  $('opDate').disabled=locked||state.startedAt!==null;
  $('opStartTime').value=state.operationStartTime;
  $('opStartTime').disabled=locked||state.startedAt!==null;
  $('startOperation').disabled=locked||state.startedAt!==null;
  $('add').disabled=locked;
  $('equal').disabled=locked;
  $('weights').disabled=locked;
  $('opStatus').textContent=locked?'FINALIZADA':'EN CURSO';
  $('opStatus').className=locked?'ended':'running';
  $('finishedAt').textContent=locked?'Finalizada: '+new Date(state.finished).toLocaleString('es-CO'):'';
  $('startedAt').textContent=state.startedAt!==null?'Inicio de operación: '+new Date(state.startedAt).toLocaleString('es-CO'):'';
  const body=$('pilots');
  body.replaceChildren();
  state.pilots.forEach((p,
  i)=>{
    const tr=el('tr');
    cell(tr,
    input('text',
    p.name,
    v=>{
      p.name=v;
      calculate()
    },
    locked));
    const role=el('select',undefined,'role-select');
    roles.forEach(r=>{
      const o=el('option',
      r);
      o.value=r;
      role.append(o)
    });
    role.value=p.role;
    role.disabled=locked;
    role.onchange=()=>{
      p.role=role.value;
      p.w=weight(p.role);
      render()
    };
    cell(tr,
    role);
    const manual=locked||p.status==='running'||p.status==='retired';
    const h=numberStepper(
    Math.floor(p.acc/3600000),
    v=>{
      p.acc=(num(v)*60+num(m.input.value))*60000;
      calculate()
    },
    manual,
    1);
    const m=numberStepper(
    Math.floor(p.acc/60000)%60,
    v=>{
      p.acc=(num(h.input.value)*60+num(v))*60000;
      calculate()
    },
    manual,
    1);
    cell(tr,
    h);
    cell(tr,
    m);
    cell(tr,
    numberStepper(
    p.w,
    v=>{
      p.w=num(v);
      calculate()
    },
    locked));
    const parts=p.first===null?{time:''}:localParts(p.first),
    timeBox=el('div',undefined,'time-cell'),
    timeInput=input('text',parts.time,()=>{
    },locked||p.status!=='ready');
    timeInput.inputMode='numeric';
    timeInput.maxLength=8;
    timeInput.placeholder='HH:MM:SS';
    const commitManualStart=()=>{
      if(!timeInput.value)return;
      const t=manualStartTimestamp(timeInput.value);
      if(!Number.isFinite(t)||t>Date.now()){
        alert('Selecciona una fecha y hora válida, no futura.');
        render();
        return
      }
      resume(p,
      t);
      render()
    };
    timeInput.onchange=commitManualStart;
    timeBox.append(timeInput);
    if(p.first!==null)timeBox.append(el('span',operationDay(p.first),'day-badge'));
    cell(tr,
    timeBox);
    const tm=el('span',
    elapsed(duration(p)),
    'timer');
    tm.dataset.timer=i;
    cell(tr,
    tm);
    const actions=el('div',
    undefined,
    'pilot-actions');
    const labels={
      ready:'Sin iniciar',
      running:'Activo',
      paused:'En pausa',
      retired:'Retirado'
    };
    actions.append(el('div',
    labels[p.status]||p.status,
    'status-pill '+(p.status==='running'?'running':p.status==='paused'?'paused':'ended')));
    if(!locked){
      if(p.status==='running')button(actions,
      'Pausar / detener',
      ()=>{
        pause(p);
        render()
      });
      else if(p.status==='retired')button(actions,
      'Reincorporar',
      ()=>{
        resume(p);
        render()
      });
      else button(actions,
      p.status==='ready'?'Iniciar ahora':'Reanudar',
      ()=>{
        resume(p);
        render()
      });
      if(p.status!=='retired')button(actions,
      'Retirar',
      ()=>{
        pause(p,
        Date.now(),
        'retired');
        render()
      });
      button(actions,
      'Eliminar',
      ()=>{
        if(confirm('¿Eliminar a '+p.name+' y perder su participación? Para conservarla, usa Retirar.')){
          state.pilots.splice(i,
          1);
          render()
        }
      },
      false,
      'compact danger')
    }
    cell(tr,
    actions);
    body.append(tr)
  });
  renderInventory();
  calculate()
}
function renderInventory(){
  const body=$('inventory');
  body.replaceChildren();
  state.inventory.forEach((x,
  i)=>{
    const tr=el('tr');
    if(i<types.length)cell(tr,
    el('span',
    x.name));
    else{
      const box=el('div');
      box.append(input('text',
      x.name,
      v=>{
        x.name=v;
        calculate()
      }));
      button(box,
      'Eliminar',
      ()=>{
        if(confirm('¿Eliminar este material?')){
          state.inventory.splice(i,
          1);
          renderInventory();
          calculate()
        }
      });
      cell(tr,
      box)
    }
    for(const k of ['raw','rp','compressed','cp']){
      const a=input('number',
      x[k],
      v=>{
        x[k]=k==='raw'||k==='compressed'?qty(v):num(v);
        if(k==='rp'||k==='cp')delete x[k+'Quote'];
        calculate()
      });
      if(k==='raw'||k==='compressed')a.step='1';
      a.onchange=()=>{
        a.value=x[k]
      };
      cell(tr,
      a)
    }
    body.append(tr)
  });
  $('legacy').textContent=state.legacy?'Inventario anterior sin clasificar: '+fmt(num(state.legacy.total))+' unidades, precio '+fmt(num(state.legacy.price))+' ISK. Introduce esas cantidades en sus tipos reales; no se suman automáticamente.':''
}
// Allocation and summary calculations
function allocate(total,fractions){
  const raw=fractions.map(f=>f*total),
  out=raw.map(Math.floor);
  if(fractions.some(f=>f>0)){
    const order=raw.map((v,
    i)=>({
      i,
      r:v-out[i]
    })).sort((a,
    b)=>b.r-a.r||a.i-b.i);
    let left=total-out.reduce((a,
    b)=>a+b,
    0);
    for(let i=0;i<left&&i<order.length;i++)out[order[i].i]++
  }
  return out
}
function inventorySignature(){
  return JSON.stringify(activeMaterials().map(a=>[normName(a.name),
  qty(a.x[a.q])]).sort((a,
  b)=>a[0].localeCompare(b[0])))
}
function valuationValid(){
  return state.valuation&&state.valuation.signature===inventorySignature()
}
function distribution(now=Date.now()){
  const rows=state.pilots.map(p=>({
    name:p.name,
    role:p.role,
    w:num(p.w),
    ms:duration(p,
    now)
  }));
  const sum=rows.reduce((a,
  p)=>a+p.ms*p.w,
  0);
  rows.forEach(p=>{
    p.fraction=sum?p.ms*p.w/sum:0;
    p.units=0;
    p.value=0
  });
  const materials=[];
  state.inventory.forEach(x=>{
    for(const [q,pr,prefix] of [['raw','rp',''],['compressed','cp','Compressed ']])if(qty(x[q])){
      const total=qty(x[q]),
      price=num(x[pr]),
      shares=allocate(total,
      rows.map(p=>p.fraction));
      shares.forEach((s,
      i)=>{
        rows[i].units+=s;
        rows[i].value+=s*price
      });
      materials.push({
        name:prefix+x.name,
        total,
        price,
        shares,
        left:total-shares.reduce((a,
        b)=>a+b,
        0)
      })
    }
  });
  const estimated=!!valuationValid();
  if(estimated)rows.forEach(p=>p.value=state.valuation.total*p.fraction);
  return {
    estimated,
    rows,
    materials,
    total:materials.reduce((a,
    x)=>a+x.total,
    0),
    value:estimated?state.valuation.total:materials.reduce((a,
    x)=>a+x.total*x.price,
    0),
    left:materials.reduce((a,
    x)=>a+x.left,
    0)
  }
}
function renderResults(d){
  const root=$('results'),
  signature=JSON.stringify([d.rows.length,d.materials.map(x=>x.name),d.estimated]);
  let table=root.querySelector('.result-table');
  if(!table||table.dataset.signature!==signature){
    root.replaceChildren();
    table=el('table',
    undefined,
    'result-table');
    table.dataset.signature=signature;
    const head=el('thead'),
    hr=el('tr');
    ['Piloto',
    'Tiempo',
    'Participaci\u00f3n',
    ...d.materials.map(x=>x.name),
    'Total unidades',
    d.estimated?'ISK estimado (proporcional)':'ISK (precios unitarios)'].forEach(v=>hr.append(el('th',
    v)));
    head.append(hr);
    table.append(head,el('tbody'));
    root.append(table)
  }
  const body=table.tBodies[0],
  rows=[...d.rows.map((p,
  i)=>[p.name,
  elapsed(p.ms),
  fmt(p.fraction*100)+'%',
  ...d.materials.map(x=>fmt(x.shares[i])),
  fmt(p.units),
  fmt(p.value)]),
  ['TOTAL ASIGNADO',
  '',
  fmt(d.rows.reduce((a,
  p)=>a+p.fraction,
  0)*100)+'%',
  ...d.materials.map(x=>fmt(x.total-x.left)),
  fmt(d.total-d.left),
  fmt(d.rows.reduce((a,
  p)=>a+p.value,
  0))]];
  while(body.rows.length<rows.length)body.append(el('tr'));
  while(body.rows.length>rows.length)body.lastElementChild.remove();
  rows.forEach((values,
  i)=>{
    const tr=body.rows[i];
    while(tr.cells.length<values.length)tr.append(el('td'));
    while(tr.cells.length>values.length)tr.lastElementChild.remove();
    values.forEach((value,
    j)=>{
      const cell=tr.cells[j],text=String(value);
      if(cell.textContent!==text){
        if(cell.firstChild?.nodeType===3)cell.firstChild.data=text;
        else cell.textContent=text
      }
    })
  });
  let warning=root.querySelector('.warning');
  if(d.left){
    if(!warning){
      warning=el('p',
      undefined,
      'warning');
      root.append(warning)
    }
    warning.textContent='Hay unidades sin repartir: verifica los tiempos y multiplicadores.'
  }
  else warning?.remove()
}
function calculate(persist=true){
  const d=distribution();
  $('clock').textContent=new Date().toLocaleString('es-CO',
  {
    hour12:false
  });
  $('eveClock').textContent=new Date().toLocaleTimeString('en-GB',
  {
    timeZone:'UTC',
    hour12:false
  });
  document.querySelectorAll('[data-timer]').forEach(t=>{
    t.textContent=elapsed(d.rows[+t.dataset.timer].ms)
  });
  $('count').textContent='('+d.rows.length+' inscritos · '+state.pilots.filter(p=>p.status==='running').length+' activos)';
  $('units').textContent=fmt(d.total);
  $('value').textContent=fmt(d.value);
  $('priceStatus').textContent=state.valuation?(d.estimated?'Valoración aplicada · '+state.valuation.mode.toUpperCase()+' · '+fmt(state.valuation.total)+' ISK':'Inventario modificado: valoración anterior desactivada. Actualiza el total y pulsa Aplicar valoración.'):'Valoración por precios unitarios (Janice '+(state.quoteMode||'split').toUpperCase()+' o manuales).';
  $('left').textContent=fmt(d.left);
  $('time').textContent=fmt(d.rows.reduce((a,
  p)=>a+p.ms,
  0)/3600000)+' h';
  renderResults(d);
  if(persist)save()
}
// Operation controls and exports
$('add').onclick=()=>{
  state.pilots.push(pilot('Nuevo piloto'));
  render()
};
$('equal').onclick=()=>{
  state.pilots.forEach(p=>p.w=1);
  render()
};
$('weights').onclick=()=>{
  state.pilots.forEach(p=>p.w=weight(p.role));
  render()
};
$('opTitle').oninput=()=>{
  state.title=$('opTitle').value;
  save()
};
$('opDate').onchange=()=>{
  state.operationDate=$('opDate').value;
  save()
};
$('opStartTime').onchange=()=>{
  state.operationStartTime=$('opStartTime').value;
  save()
};
$('startOperation').onclick=()=>{
  if(state.finished!==null||state.startedAt!==null)return;
  const date=$('opDate').value,
  time=$('opStartTime').value,
  now=new Date(date+'T'+normalizedTime(time)).getTime();
  if(!date||!validClockTime(time)||!Number.isFinite(now)||now>Date.now()){
    alert('Selecciona una fecha y hora de inicio válidas, no futuras.');
    return
  }
  state.operationDate=date;
  state.operationStartTime=normalizedTime(time);
  state.startedAt=now;
  state.pilots.forEach(p=>{
    if(p.status==='ready')resume(p,now)
  });
  render()
};
$('finish').onclick=()=>{
  if(confirm('¿Finalizar toda la operación? Se congelarán los tiempos y las participaciones.')){
    const now=Date.now();
    state.pilots.forEach(p=>{
      if(p.status==='running')pause(p,
      now)
    });
    state.finished=now;
    render()
  }
};
$('reset').onclick=()=>{
  if(confirm('¿Empezar una nueva operación? Exporta la actual antes: se borrarán tiempos e inventario.')){
    state=defaults();
    loadValuation();
    render()
  }
};
$('custom').onclick=()=>{
  state.inventory.push(item('Otro material'));
  renderInventory();
  calculate()
};
// Report generation
function report(){
  const d=distribution();
  return 'REPARTO DE HIELO — '+(state.finished!==null?'FINALIZADO':'PROVISIONAL')+'\nTotal: '+fmt(d.total)+' unidades | '+fmt(d.value)+' ISK'+(d.estimated?' (estimación proporcional · '+state.valuation.mode.toUpperCase()+')\nJanice: '+(state.valuation.url||'Sin enlace'):' (precios unitarios)')+'\n\n'+d.rows.map((p,
  i)=>p.name+' | '+elapsed(p.ms)+' | '+fmt(p.fraction*100)+'%\n'+d.materials.map(x=>x.name+': '+fmt(x.shares[i])).join('\n')+'\nTotal: '+fmt(p.units)+' unidades | '+fmt(p.value)+' ISK').join('\n\n')+'\nSin repartir: '+fmt(d.left)
}
$('copy').onclick=async()=>{
  const s=report();
  try{
    await navigator.clipboard.writeText(s);
    $('status').textContent='Reparto copiado.'
  }
  catch(e){
    const t=el('textarea');
    t.value=s;
    t.style.width='100%';
    t.rows=12;
    document.body.append(t);
    t.select();
    try{
      if(document.execCommand('copy')){
        t.remove();
        $('status').textContent='Reparto copiado.';
        return
      }
    }
    catch(e){
    }
    $('status').textContent='Copia manualmente el informe al final de la página.'
  }
};
$('csv').onclick=()=>{
  const d=distribution(),
  safe=v=>typeof v==='string'&&/^[=+@\-\t\r]/.test(v)?"'"+v:v,
  quote=v=>'"'+String(safe(v)).replace(/"/g,
  '""')+'"';
  const rows=[['Piloto',
  'Función',
  'Tiempo',
  'Multiplicador',
  'Porcentaje',
  ...d.materials.map(x=>x.name),
  'Total unidades',
  d.estimated?'ISK estimado (proporcional)':'ISK (precios unitarios)'],
  ...d.rows.map((p,
  i)=>[p.name,
  p.role,
  elapsed(p.ms),
  p.w,
  p.fraction*100,
  ...d.materials.map(x=>x.shares[i]),
  p.units,
  p.value])];
  const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(';')).join('\r\n')],
  {
    type:'text/csv;charset=utf-8'
  }));
  const a=el('a');
  a.href=url;
  a.download='reparto-hielo.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),
  1000)
};
// Inventory import and Janice valuation
const normName=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
function parseInventory(text){
  const entries=new Map(),
  errors=[];
  text.split(/\r?\n/).forEach((line,
  i)=>{
    line=line.trim().replace(/\\+$/,
    '').trim();
    if(!line)return;
    let namePart,
    qPart,
    quote=null;
    const cols=line.split(/\t+/).map(v=>v.trim());
    if(cols.length===5){
      [namePart,
      qPart]=cols;
      const percent=Number(cols[2].replace(/%$/,
      '')),
      buy=parseISK(cols[3]),
      sell=parseISK(cols[4]);
      if(!cols[2]||!cols[3]||!cols[4]||!Number.isFinite(percent)||percent<0||percent>100||!Number.isFinite(buy)||!Number.isFinite(sell)||buy<0||sell<0){
        errors.push('Precios o porcentaje inválidos en línea '+(i+1));
        return
      }
      quote={
        buy,
        sell
      }
    }
    else{
      const m=line.match(/^(.+?)\s+([\d.,]+)$/);
      if(!m||cols.length>2){
        errors.push('Línea '+(i+1)+': '+line);
        return
      }
      [,
      namePart,
      qPart]=m
    }
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:\.\d{3})+)$/.test(qPart)){
      errors.push('Cantidad inválida en línea '+(i+1));
      return
    }
    const q=Number(qPart.replace(/[,.]/g,
    '')),
    compressed=/^compressed\s+/i.test(namePart),
    name=namePart.replace(/^compressed\s+/i,
    '').trim().replace(/\s+/g,
    ' '),
    k=normName(name)+'|'+compressed,
    prev=entries.get(k);
    if(!name||!Number.isSafeInteger(q)||q>1e12||(prev?.q||0)+q>1e12){
      errors.push('Cantidad inválida en línea '+(i+1));
      return
    }
    if(prev?.quote&&quote&&(prev.quote.buy!==quote.buy||prev.quote.sell!==quote.sell)){
      errors.push('Precios distintos para el mismo material en línea '+(i+1));
      return
    }
    entries.set(k,
    {
      name,
      compressed,
      q:(prev?.q||0)+q,
      quote:quote||prev?.quote||null
    })
  });
  return {
    entries:[...entries.values()],
    errors
  }
}
function quotePrice(q,mode){
  return mode==='buy'?q.buy:mode==='sell'?q.sell:(q.buy+q.sell)/2
}
function importBulk(add){
  const {
    entries,
    errors
  }
  =parseInventory($('bulk').value);
  if(errors.length||!entries.length){
    $('importStatus').textContent=errors.length?'No se importó nada. Corrige:\n'+errors.join('\n'):'Pega al menos una línea válida.';
    return
  }
  if(!add&&state.inventory.some(x=>x.raw||x.compressed)&&!confirm('¿Reemplazar todas las cantidades actuales?'))return;
  const next=state.inventory.map(x=>({
    ...x,
    ...(add?{
    }
    :{
      raw:0,
      compressed:0
    })
  }));
  const mode=$('quoteMode').value;
  for(const e of entries){
    let x=next.find(x=>normName(x.name)===normName(e.name));
    if(!x){
      x=item(e.name);
      next.push(x)
    }
    const k=e.compressed?'compressed':'raw',
    pr=e.compressed?'cp':'rp';
    if(x[k]+e.q>1e12){
      $('importStatus').textContent='Cantidad acumulada demasiado alta: '+e.name;
      return
    }
    x[k]+=e.q;
    if(e.quote){
      x[pr+'Quote']=e.quote;
      x[pr]=quotePrice(e.quote,
      mode)
    }
  }
  state.inventory=next;
  state.quoteMode=mode;
  const priced=entries.filter(e=>e.quote).length;
  if(priced){
    delete state.valuation;
    loadValuation()
  }
  renderInventory();
  calculate();
  $('importStatus').textContent=`${entries.length} materiales importados · ${fmt(entries.reduce((a,e)=>a+e.q,0))} unidades. ${add?'Sumadas':'Inventario reemplazado'}. ${priced?priced+' materiales con precios Janice ('+mode.toUpperCase()+').':''}`
}
$('quoteMode').onchange=()=>{
  state.quoteMode=$('quoteMode').value;
  for(const x of state.inventory)for(const pr of ['rp','cp'])if(x[pr+'Quote'])x[pr]=quotePrice(x[pr+'Quote'],
  state.quoteMode);
  delete state.valuation;
  loadValuation();
  renderInventory();
  calculate()
};
$('importReplace').onclick=()=>importBulk(false);
$('importAdd').onclick=()=>importBulk(true);
function activeMaterials(){
  return state.inventory.flatMap(x=>[['raw',
  'rp',
  ''],
  ['compressed',
  'cp',
  'Compressed ']].filter(([q])=>qty(x[q])).map(([q,
  p,
  prefix])=>({
    x,
    q,
    p,
    name:prefix+x.name
  })))
}
$('copyInventory').onclick=async()=>{
  const t=activeMaterials().map(a=>a.name+'\t'+qty(a.x[a.q])).join('\n');
  if(!t){
    $('importStatus').textContent='No hay materiales.';
    return
  }
  try{
    await navigator.clipboard.writeText(t);
    $('importStatus').textContent='Inventario copiado.'
  }
  catch{
    $('bulk').value=t;
    $('bulk').focus();
    $('bulk').select();
    $('importStatus').textContent='Seleccionado para copiar con Ctrl+C.'
  }
};
function janiceLink(v){
  if(!v.trim())return '';
  try{
    const u=new URL(v.trim());
    if(u.protocol==='https:'&&u.hostname==='janice.e-351.com'&&/^\/a\/[a-zA-Z0-9]+\/?$/.test(u.pathname))return u.href
  }
  catch{
  }
  return null
}
function parseISK(v){
  v=v.trim().replace(/\s*ISK$/i,
  '').replace(/\s/g,
  '');
  if(/^\d+(?:[.,]\d{1,2})?$/.test(v))return Number(v.replace(',',
  '.'));
  if(/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(v))return Number(v.replace(/\./g,
  '').replace(',',
  '.'));
  if(/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(v))return Number(v.replace(/,/g,
  ''));
  return NaN
}
function loadValuation(){
  $('quoteMode').value=state.quoteMode||'split';
  $('janiceUrl').value=state.valuation?.url||'';
  $('janiceTotal').value=state.valuation?.total??'';
  $('priceMode').value=state.valuation?.mode||'split';
}
$('openJanice').onclick=()=>{
  const url=janiceLink($('janiceUrl').value);
  if(url===null){
    alert('Introduce un enlace válido de valoración de Janice.');
    return
  }
  window.open(url||'https://janice.e-351.com/',
  '_blank',
  'noopener,noreferrer')
};
$('applyValuation').onclick=()=>{
  const url=janiceLink($('janiceUrl').value),
  total=parseISK($('janiceTotal').value);
  if(url===null||!Number.isFinite(total)||total<0||total>Number.MAX_SAFE_INTEGER||!activeMaterials().length){
    alert('Introduce un total válido en ISK, un enlace válido (opcional) y un inventario no vacío.');
    return
  }
  state.valuation={
    url,
    total,
    mode:$('priceMode').value,
    signature:inventorySignature()
  };
  loadValuation();
  calculate()
};
$('clearValuation').onclick=()=>{
  delete state.valuation;
  loadValuation();
  calculate()
};
loadValuation();
render();
setInterval(()=>calculate(false),1000);
