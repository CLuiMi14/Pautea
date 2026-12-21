
const $=s=>document.querySelector(s);
const COLORS=['#8a8a7a','#2f5d62','#c2703d','#7a5c9e','#b8963a','#3d7a4a','#b3261e','#3b6ea5'];
const iso=d=>d.toISOString().slice(0,10);
const today=iso(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)};
const fmt=s=>{if(!s)return'';const d=new Date(s+'T12:00:00');return ['dom','lun','mar','mié','jue','vie','sáb'][d.getDay()]+' '+String(d.getDate()).padStart(2,'0')+'-'+['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getMonth()]};
const uid=()=>Math.random().toString(36).slice(2,9);
let S;
function seed(){
 const m1=uid();
 return{types:[{id:'nota',n:'Nota',c:0,f:false},{id:'acuerdo',n:'Acuerdo',c:1,f:false},{id:'compromiso',n:'Compromiso',c:2,f:true},{id:'tarea',n:'Tarea',c:3,f:true},{id:'duda',n:'Duda',c:4,f:false},{id:'decision',n:'Decisión',c:5,f:false}],
 people:[],meets:[{id:m1,name:'',date:today,att:[]}],notes:[],cur:m1,created:Date.now(),lastBackup:0};
}
try{S=JSON.parse(localStorage.getItem('pautea_v1'))}catch(e){}
if(!S||!S.types||!S.meets||!S.meets.length||!S.notes)S=seed();
if(!S.meets.some(m=>m.id===S.cur))S.cur=S.meets[0].id;
const save=()=>{try{localStorage.setItem('pautea_v1',JSON.stringify(S))}catch(e){}};
const T=id=>S.types.find(t=>t.id===id)||{n:'?',c:0,f:false};
const M=id=>S.meets.find(m=>m.id===id);
let ui={tab:'rec',metaOpen:false,type:'nota',draft:{x:'',d:'',r:''},savedOpen:true,sheet:null,toast:'',f:{type:'',who:'',state:'',month:''}};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tag=t=>`<span class="tag" style="background:${COLORS[T(t).c]}">${esc(T(t).n)}</span>`;
function toast(m,undo){ui.toast=m;ui.undo=undo||null;render();clearTimeout(toast.t);toast.t=setTimeout(()=>{ui.toast='';ui.undo=null;render()},undo?8000:3500)}
function doUndo(){const f=ui.undo;ui.toast='';ui.undo=null;if(f)f();save();render()}
function render(){
 const a=document.activeElement,id=a&&a.id,pos=a&&a.selectionStart;
 const top={rec:'📝 Apuntes',dash:'📊 Dashboard',set:'⚙️ Ajustes'}[ui.tab];
 let h=`<div class="top"><span style="display:flex;align-items:center;gap:8px"><img src="icon-192.png" width="28" height="28" style="border-radius:7px" alt="">${top}</span><button class="i" onclick="sheet('info')">i</button></div><main id="main">`;
 h+=bkBanner();h+= ui.tab==='rec'?recV():ui.tab==='dash'?dashV():setV();
 h+=`</main>`;
 h+= ui.tab==='rec'?`<div class="bar"><button class="mic ${ui.listening?'rec':''}" onclick="dictar()" title="Dictar">${ui.listening?'⏹':'🎤'}</button><button class="ok" onclick="accept()">Aceptar</button></div>`:'';
 h+=`<div class="menu">${[['rec','📝','Reunión'],['dash','📊','Dashboard'],['set','⚙️','Ajustes']].map(([k,i,n])=>`<button class="${ui.tab===k?'on':''}" onclick="go('${k}')"><b>${i}</b>${n}</button>`).join('')}</div>`;
 if(ui.sheet)h+=`<div class="shade" onclick="if(event.target===this)closeSheet()"><div class="sheet">${sheetV()}</div></div>`;
 if(ui.toast)h+=`<div class="toast"><span>${esc(ui.toast)}</span>${ui.undo?'<button onclick="doUndo()">Deshacer</button>':''}</div>`;
 const mainScroll=$('#main')?$('#main').scrollTop:0;
 $('#app').innerHTML=h;
 if($('#main'))$('#main').scrollTop=mainScroll;
 if(id&&$('#'+id)){$('#'+id).focus();try{$('#'+id).setSelectionRange(pos,pos)}catch(e){}}
}
const go=k=>{ui.tab=k;render()};
function recV(){
 const m=M(S.cur);const tp=T(ui.type);
 let h=`<div class="rec2"><div class="colL"><div class="meet" onclick="ui.metaOpen=!ui.metaOpen;render()"><div style="display:flex;justify-content:space-between"><b>${esc(m.name||'Reunión sin título')} ✎</b><span>${ui.metaOpen?'▴':'▾'}</span></div>${fmt(m.date)} · ${m.att.length} asistente${m.att.length==1?'':'s'}</div>`;
 if(ui.metaOpen){
  h+=`<div class="meetbody"><label>Nombre</label><input id="mn" value="${esc(m.name)}" placeholder="Reunión sin título" oninput="M(S.cur).name=this.value;save()">
  <label>Fecha de la reunión</label><input id="md" type="date" value="${m.date}" onchange="M(S.cur).date=this.value;save();render()">
  <label>Asistentes</label><div class="chips">${m.att.map(p=>`<button class="on" onclick="rmAtt('${esc(p)}')">${esc(p)} ✕</button>`).join('')}</div>
  <input id="ma" placeholder="Escribe un nombre y busca en el banco…" oninput="ui.attq=this.value;render()" value="${esc(ui.attq||'')}" onkeydown="if(event.key==='Enter')addAtt(this.value)">
  <div class="sug">${sug().map(p=>`<button onclick="addAtt('${esc(p)}')">+ ${esc(p)}</button>`).join('')}${ui.attq&&!S.people.some(p=>p.toLowerCase()===ui.attq.toLowerCase())?`<button onclick="addAtt(ui.attq)">+ Agregar “${esc(ui.attq)}”</button>`:''}</div>
  <div class="chips"><button onclick="newMeet()">＋ Nueva reunión</button><button onclick="sheet('pick')">Cambiar de reunión</button></div></div>`;
 }
 h+=`<div class="chips">${S.types.map(t=>`<span class="chip"><button class="${t.id===ui.type?'on':''}" onclick="ui.type='${t.id}';render()">${esc(t.n)} <span class="ed" onclick="event.stopPropagation();sheet('type','${t.id}')">✎</span></button></span>`).join('')}</div>`;
 h+=`<div class="card new">${tag(ui.type)}<textarea id="dx" rows="6" placeholder="Escribe aquí…" oninput="ui.draft.x=this.value">${esc(ui.draft.x)}</textarea>`;
 if(tp.f)h+=`<div class="row"><div><input id="dd" type="date" value="${ui.draft.d}" onchange="ui.draft.d=this.value;render()" title="Fecha comprometida"></div><div><input id="dr" list="pp" placeholder="👤 Responsable" value="${esc(ui.draft.r)}" oninput="ui.draft.r=this.value"><datalist id="pp">${allPeople().map(p=>`<option value="${esc(p)}">`).join('')}</datalist></div></div>
  <div class="chips"><button onclick="qd(0)">Hoy</button><button onclick="qd(1)">Mañana</button><button onclick="qd(7)">+1 sem</button></div><div class="muted">Fecha comprometida (no la de la reunión)</div>`;
 h+=`</div></div><div class="colR">`;
 const list=S.notes.filter(n=>n.m===S.cur).slice().reverse();
 h+=`<div class="sec" onclick="ui.savedOpen=!ui.savedOpen;render()">Ya guardados (${list.length}) <span class="arr">${ui.savedOpen?'▾':'▸'}</span></div>`;
 h+=`<div class="saved ${ui.savedOpen?'':'shut'}">`+(list.map(n=>`<div class="card"><div style="display:flex;justify-content:space-between;align-items:flex-start">${tag(n.t)}<button onclick="sheet('note','${n.id}')">✎ Editar</button></div><div>${esc(n.x)}</div>${n.d||n.r?`<div class="muted">${n.r?'👤 '+esc(n.r):''} ${n.d?'· 📅 '+fmt(n.d):''}</div>`:''}</div>`).join('')||'<div class="muted">Aún nada guardado.</div>')+`</div></div></div>`;
 return h;
}
const allPeople=()=>[...new Set([...S.people,...M(S.cur).att])];
const sug=()=>{const q=(ui.attq||'').toLowerCase(),m=M(S.cur);return S.people.filter(p=>!m.att.includes(p)&&p.toLowerCase().includes(q)).slice(0,6)};
function addAtt(p){p=(p||'').trim();if(!p)return;const m=M(S.cur);if(!m.att.includes(p))m.att.push(p);if(!S.people.some(x=>x.toLowerCase()===p.toLowerCase()))S.people.push(p);ui.attq='';save();render()}
function rmAtt(p){const m=M(S.cur);m.att=m.att.filter(x=>x!==p);save();render()}
function newMeet(){const id=uid();S.meets.push({id,name:'',date:today,att:[]});S.cur=id;ui.metaOpen=true;save();render()}
function qd(n){ui.draft.d=addDays(today,n);render()}
let rec=null;
async function dictar(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){toast('Este navegador no tiene dictado. Usa el micrófono del teclado.');return}
 if(rec){rec.stop();return}
 const r=new SR();r.lang='es-CL';r.interimResults=true;r.continuous=true;
 try{if(!navigator.onLine&&SR.available){const st=await SR.available({langs:['es-CL'],processLocally:true});if(st==='available'||st===true)r.processLocally=true}}catch(e){}
 const base=ui.draft.x;
 r.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;ui.draft.x=(base?base+' ':'')+t;const el=$('#dx');if(el)el.value=ui.draft.x};
 r.onerror=e=>{const m={'not-allowed':'Permiso de micrófono denegado.','service-not-allowed':'Sin internet o sin paquete de voz. Usa el micrófono del teclado.','network':'Sin internet. Usa el micrófono del teclado.','no-speech':'No te escuché. Intenta de nuevo.'}[e.error]||('Dictado: '+e.error);toast(m)};
 r.onend=()=>{rec=null;ui.listening=false;render()};
 rec=r;ui.listening=true;try{r.start()}catch(e){rec=null;ui.listening=false}render()}
function accept(){
 const x=ui.draft.x.trim();if(!x){toast('Escribe algo antes de aceptar.');return}
 const tp=T(ui.type);
 S.notes.push({id:uid(),m:S.cur,t:ui.type,x,d:tp.f?ui.draft.d:'',r:tp.f?ui.draft.r.trim():'',done:false});
 if(tp.f&&ui.draft.r.trim())addPersonBank(ui.draft.r.trim());
 ui.draft={x:'',d:'',r:''};save();toast('Guardado ✔');setTimeout(()=>{const t=$('#dx');t&&t.focus()},50)}
function addPersonBank(p){if(!S.people.some(x=>x.toLowerCase()===p.toLowerCase()))S.people.push(p)}
/* dashboard */
function dashV(){
 const f=ui.f;let L=S.notes.filter(n=>(!f.type||n.t===f.type)&&(!f.who||n.r===f.who||(M(n.m)&&M(n.m).att.includes(f.who)))&&(!f.month||M(n.m).date.slice(0,7)===f.month)&&(!f.state||(f.state==='pend'&&T(n.t).f&&!n.done)||(f.state==='venc'&&isLate(n))||(f.state==='hecho'&&n.done)));
 const trk=S.notes.filter(n=>T(n.t).f);
 let h=`<div class="kpi"><div><b>${S.notes.length}</b>Apuntes</div><div><b>${trk.filter(n=>!n.done).length}</b>Pendientes</div><div><b class="late">${S.notes.filter(isLate).length}</b>Vencidos</div><div><b>${S.meets.length}</b>Reuniones</div></div>`;
 h+=`<div class="chips"><button class="${!f.type?'on':''}" onclick="ui.f.type='';render()">Todos</button>${S.types.map(t=>`<button class="${f.type===t.id?'on':''}" onclick="ui.f.type='${t.id}';render()">${esc(t.n)}</button>`).join('')}</div>`;
 const months=[...new Set(S.meets.map(m=>m.date.slice(0,7)))].sort().reverse();
 h+=`<div class="row"><select onchange="ui.f.month=this.value;render()"><option value="">📅 Todas las fechas</option>${months.map(x=>`<option ${f.month===x?'selected':''} value="${x}">${x}</option>`).join('')}</select><select onchange="ui.f.who=this.value;render()"><option value="">👤 Todos</option>${S.people.map(p=>`<option ${f.who===p?'selected':''}>${esc(p)}</option>`).join('')}</select><select onchange="ui.f.state=this.value;render()"><option value="">Estado</option><option value="pend" ${f.state==='pend'?'selected':''}>Pendientes</option><option value="venc" ${f.state==='venc'?'selected':''}>Vencidos</option><option value="hecho" ${f.state==='hecho'?'selected':''}>Hechos</option></select></div>`;
 const ms=[...new Set(L.map(n=>n.m))].map(M).filter(Boolean).sort((a,b)=>b.date.localeCompare(a.date));
 h+=ms.map(m=>`<div class="mh">${esc(m.name||'Reunión sin título')} · ${fmt(m.date)}</div><div class="muted">👥 ${esc(m.att.join(', ')||'sin asistentes')}</div>`+L.filter(n=>n.m===m.id).map(n=>`<div class="li"><div>${tag(n.t)}<br>${esc(n.x)}${n.r||n.d?`<div class="${isLate(n)?'late':'muted'}">${n.r?'👤 '+esc(n.r):''} ${n.d?'· 📅 '+fmt(n.d)+(isLate(n)?' vencida':''):''}</div>`:''}</div>${T(n.t).f?`<input type="checkbox" ${n.done?'checked':''} onchange="tog('${n.id}')">`:''}</div>`).join('')).join('')||'<p class="muted">Sin resultados.</p>';
 h+=`<div class="chips" style="margin-top:14px"><button class="ok" style="flex:1;height:48px" onclick="sheet('export')">Exportar para el Semáforo</button></div>`;
 return h;
}
const isLate=n=>T(n.t).f&&!n.done&&n.d&&n.d<today;
function tog(id){const n=S.notes.find(x=>x.id===id);n.done=!n.done;save();render()}
/* ajustes */
function setV(){
 let h=`<div class="mh" style="margin-top:0">Tipos de anotación</div><div class="tlist">${S.types.map((t,i)=>`<div class="li"><div>${tag(t.id)} ${t.f?'<span class="muted">pide fecha y responsable</span>':''}</div><div style="display:flex;gap:4px"><button onclick="mv(${i},-1)">▲</button><button onclick="mv(${i},1)">▼</button><button onclick="sheet('type','${t.id}')">✎</button></div></div>`).join('')}</div><div class="chips"><button onclick="sheet('type','')">＋ Agregar tipo</button></div>`;
 h+=`<div class="mh">Banco de asistentes</div><div class="chips">${S.people.map((p,i)=>`<button onclick="sheet('person',${i})">${esc(p)} ✎</button>`).join('')}<button onclick="sheet('person',-1)">＋ Agregar</button></div>`;
 h+=`<div class="mh">Respaldo</div><div class="chips"><button onclick="exportBackup()">💾 Guardar respaldo</button><button onclick="$('#file').click()">📂 Importar respaldo</button><button onclick="sheet('export')">➡ Texto para Semáforo</button></div><p class="muted">Último respaldo: ${S.lastBackup?new Date(S.lastBackup).toLocaleDateString('es-CL'):'nunca'}. Todo queda guardado en tu equipo y funciona sin internet.</p><div id="clm-host"></div>`;
 return h;
}
function mv(i,d){const j=i+d;if(j<0||j>=S.types.length)return;[S.types[i],S.types[j]]=[S.types[j],S.types[i]];save();render()}
/* hojas */
function sheet(k,a){ui.sheet={k,a};ui.tmp=null;render()}
function closeSheet(){ui.sheet=null;render()}
function sheetV(){
 const {k,a}=ui.sheet;
 if(k==='info')return`<h3>Cómo funciona</h3><p>• Escribe de inmediato: el recuadro ya está listo.<br>• Elige el tipo; Compromiso y Tarea piden fecha comprometida y responsable.<br>• Nombre, fecha y asistentes de la reunión se pueden llenar antes o después.<br>• ✎ edita tipos y apuntes. En Ajustes ordenas y agregas tipos.<br>• Dashboard filtra por tipo, fecha, asistente y estado.<br>• Dictado: toca 🎤 (con internet; sin internet usa el micrófono del teclado).<br>• Respaldo: guárdalo cada semana en Ajustes; la app te avisa.<br>• Exportar genera texto para el “Importar” del Semáforo.</p><button class="ok" style="width:100%;height:48px" onclick="closeSheet()">Aceptar</button>`;
 if(k==='pick')return`<h3>Cambiar de reunión</h3>${S.meets.slice().reverse().map(m=>`<div class="li"><div><b>${esc(m.name||'Reunión sin título')}</b><br><span class="muted">${fmt(m.date)}</span></div><button onclick="S.cur='${m.id}';ui.sheet=null;render()">Abrir</button></div>`).join('')}<button style="width:100%;margin-top:8px" onclick="closeSheet()">Cerrar</button>`;
 if(k==='note'){const n=S.notes.find(x=>x.id===a);const e=ui.tmp||(ui.tmp={...n});const f=T(e.t).f;
  return`<h3>Editar apunte</h3><label>Tipo</label><div class="chips">${S.types.map(t=>`<button class="${e.t===t.id?'on':''}" onclick="ui.tmp.t='${t.id}';render()">${esc(t.n)}</button>`).join('')}</div>
  <label>Texto</label><textarea id="ex" rows="5" oninput="ui.tmp.x=this.value">${esc(e.x)}</textarea>
  ${f?`<label>Fecha comprometida</label><input id="ed" type="date" value="${e.d}" onchange="ui.tmp.d=this.value"><label>Responsable</label><input id="er" list="pp2" value="${esc(e.r)}" oninput="ui.tmp.r=this.value"><datalist id="pp2">${allPeople().map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`:''}
  <div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e" onclick="delNote('${a}')">Borrar</button><button class="ok" style="height:48px" onclick="saveNote('${a}')">Aceptar</button></div>`}
 if(k==='type'){const t=a?S.types.find(x=>x.id===a):null;const e=ui.tmp||(ui.tmp=t?{...t}:{id:'',n:'',c:1,f:false});
  return`<h3>${t?'Editar tipo':'Nuevo tipo'}</h3><label>Nombre</label><input id="tn" value="${esc(e.n)}" oninput="ui.tmp.n=this.value"><label>Color</label><div class="dots">${COLORS.map((c,i)=>`<span class="${e.c===i?'sel':''}" style="background:${c}" onclick="ui.tmp.c=${i};render()"></span>`).join('')}</div>
  <div class="sw"><span>Pide fecha comprometida y responsable</span><input type="checkbox" ${e.f?'checked':''} onchange="ui.tmp.f=this.checked"></div>
  <div class="row"><button style="height:48px;color:#b3261e;${t?'':'display:none'}" onclick="delType('${a}')">Borrar</button><button class="ok" style="height:48px" onclick="saveType('${a||''}')">Aceptar</button></div>`}
 if(k==='person'){const nm=a>=0?S.people[a]:'';const e=ui.tmp||(ui.tmp={v:nm});
  return`<h3>${a>=0?'Editar asistente':'Nuevo asistente'}</h3><input id="pn" value="${esc(e.v)}" oninput="ui.tmp.v=this.value"><div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e;${a>=0?'':'display:none'}" onclick="S.people.splice(${a},1);save();closeSheet()">Borrar</button><button class="ok" style="height:48px" onclick="savePerson(${a})">Aceptar</button></div>`}
 if(k==='export'){const lines=S.notes.filter(n=>T(n.t).f&&!n.done&&n.d).map(n=>`${n.d} | ${T(n.t).n} | ${n.x} | ${n.r||'-'} | ${M(n.m).name||'Reunión'}`).join('\n');
  return`<h3>Texto para el Semáforo</h3><p class="muted">Compromisos y tareas pendientes con fecha. Cópialo y pégalo en “Importar” del Semáforo. El Semáforo crea los eventos en Calendar cuando tengas internet.</p><textarea rows="8" readonly onclick="this.select()">${esc(lines)}</textarea><button class="ok" style="width:100%;height:48px;margin-top:8px" onclick="closeSheet()">Aceptar</button>`}
 if(k==='backup')return`<h3>Respaldo</h3><p class="muted">En la app instalada será un archivo. Aquí, texto para copiar.</p><textarea rows="8" readonly onclick="this.select()">${esc(JSON.stringify(S))}</textarea><button class="ok" style="width:100%;height:48px;margin-top:8px" onclick="closeSheet()">Aceptar</button>`;
 return'';
}
function saveNote(id){const n=S.notes.find(x=>x.id===id);const e=ui.tmp;n.t=e.t;n.x=e.x.trim()||n.x;if(T(e.t).f){n.d=e.d;n.r=(e.r||'').trim();if(n.r)addPersonBank(n.r)}else{n.d='';n.r=''}save();closeSheet();toast('Cambios guardados ✔')}
function delNote(id){const idx=S.notes.findIndex(x=>x.id===id);const n=S.notes[idx];S.notes.splice(idx,1);save();closeSheet();toast('Apunte borrado',()=>{S.notes.splice(Math.min(idx,S.notes.length),0,n)})}
function saveType(id){const e=ui.tmp;if(!e.n.trim()){toast('Falta el nombre');return}if(id){Object.assign(S.types.find(t=>t.id===id),{n:e.n.trim(),c:e.c,f:e.f})}else S.types.push({id:'t'+uid(),n:e.n.trim(),c:e.c,f:e.f});save();closeSheet()}
function delType(id){if(S.notes.some(n=>n.t===id)){toast('Hay apuntes con este tipo. Cámbialos antes de borrar.');return}if(S.types.length<2)return;S.types=S.types.filter(t=>t.id!==id);if(ui.type===id)ui.type=S.types[0].id;save();closeSheet()}
function savePerson(i){const v=ui.tmp.v.trim();if(!v)return;if(i>=0){const old=S.people[i];S.people[i]=v;S.meets.forEach(m=>m.att=m.att.map(x=>x===old?v:x));S.notes.forEach(n=>{if(n.r===old)n.r=v})}else addPersonBank(v);save();closeSheet()}
render();

function bkBanner(){
 const last=S.lastBackup||S.created||Date.now();const days=Math.floor((Date.now()-last)/864e5);
 if(!S.notes.length||days<7)return'';
 return`<div class="warn">⚠️ ${S.lastBackup?'Hace '+days+' días sin respaldo.':'Aún no haces respaldo.'} <button onclick="exportBackup()">Respaldar ahora</button></div>`}
if(window.CL_MANT)window.CL_MANT.backup=()=>exportBackup();
async function exportBackup(){
 const blob=new Blob([JSON.stringify({app:'pautea',v:1,at:new Date().toISOString(),data:S})],{type:'application/json'});
 const r=await CLGuardar.guardar(blob,'pautea-respaldo-'+today+'.json',{titulo:'Respaldo Pautea'});
 if(r==='cancelado'){toast(CLGuardar.mensaje(r));return}
 S.lastBackup=Date.now();save();toast(CLGuardar.mensaje(r))}
function cleanBackup(o){
 const d=o&&o.app==='pautea'&&o.data;if(!d||!Array.isArray(d.types)||!Array.isArray(d.meets)||!Array.isArray(d.notes))throw new Error('Archivo no válido');
 const str=(v,n=2000)=>String(v??'').slice(0,n);
 const types=d.types.slice(0,60).map(t=>({id:str(t.id,40),n:str(t.n,40),c:Math.max(0,Math.min(COLORS.length-1,t.c|0)),f:!!t.f})).filter(t=>t.id&&t.n);
 if(!types.length)throw new Error('Sin tipos');
 const tid=new Set(types.map(t=>t.id));
 const meets=d.meets.slice(0,5000).map(m=>({id:str(m.id,40),name:str(m.name,200),date:/^\d{4}-\d{2}-\d{2}$/.test(m.date)?m.date:today,att:(Array.isArray(m.att)?m.att:[]).slice(0,100).map(x=>str(x,80))})).filter(m=>m.id);
 if(!meets.length)throw new Error('Sin reuniones');
 const mid=new Set(meets.map(m=>m.id));
 const notes=d.notes.slice(0,50000).map(n=>({id:str(n.id,40),m:str(n.m,40),t:tid.has(n.t)?n.t:types[0].id,x:str(n.x),d:/^\d{4}-\d{2}-\d{2}$/.test(n.d)?n.d:'',r:str(n.r,80),done:!!n.done})).filter(n=>n.id&&mid.has(n.m));
 return{types,people:(Array.isArray(d.people)?d.people:[]).slice(0,500).map(x=>str(x,80)),meets,notes,cur:mid.has(d.cur)?d.cur:meets[0].id,created:+d.created||Date.now(),lastBackup:+d.lastBackup||0}}
function importBackup(f){
 if(!f)return;const rd=new FileReader();
 rd.onload=()=>{try{
  const nd=cleanBackup(JSON.parse(rd.result));
  if(!confirm('Reemplazar tus datos ('+S.notes.length+' apuntes) por el respaldo ('+nd.notes.length+' apuntes)?\nSe guarda una copia de lo actual para poder deshacer.'))return;
  const prev=S;S=nd;save();render();toast('Respaldo importado ✔',()=>{S=prev})
 }catch(e){toast('No se pudo importar: '+e.message)}};
 rd.readAsText(f)}
document.addEventListener('change',e=>{if(e.target.id==='file'){importBackup(e.target.files[0]);e.target.value=''}});
window.addEventListener('beforeunload',()=>{try{if(rec)rec.stop()}catch(e){}});
render();
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
