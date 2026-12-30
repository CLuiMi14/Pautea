
const $=s=>document.querySelector(s);
const COLORS=['#8a8a7a','#2f5d62','#c2703d','#7a5c9e','#b8963a','#3d7a4a','#b3261e','#3b6ea5'];
const iso=d=>d.toISOString().slice(0,10);
const today=iso(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)};
const fmt=s=>{if(!s)return'';const d=new Date(s+'T12:00:00');return ['dom','lun','mar','mié','jue','vie','sáb'][d.getDay()]+' '+String(d.getDate()).padStart(2,'0')+'-'+['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getMonth()]};
const uid=()=>Math.random().toString(36).slice(2,9);
let S;
const KDEF={nota:'nota',acuerdo:'acuerdo',compromiso:'tarea',tarea:'tarea',duda:'duda',decision:'acuerdo'};
const KN={nota:'Nota (Temas tratados)',duda:'Duda',acuerdo:'Acuerdo',tarea:'Tarea'};
const PLACE0='Santiago, Región Metropolitana';
const AVISO0='De no haber comentarios u observaciones dentro de 72 horas desde la última versión, se entenderá que esta acta está aceptada.';
const mkMeet=()=>({id:uid(),name:'',date:today,att:[],org:'',place:(S&&S.acta&&S.acta.place)||PLACE0,prevT:'',prevD:'',nextD:'',nextT:'',obs:''});
function seed(){
 const m=mkMeet();
 return{types:[{id:'nota',n:'Nota',c:0,f:false,k:'nota'},{id:'acuerdo',n:'Acuerdo',c:1,f:false,k:'acuerdo'},{id:'compromiso',n:'Compromiso',c:2,f:true,k:'tarea'},{id:'tarea',n:'Tarea',c:3,f:true,k:'tarea'},{id:'duda',n:'Duda',c:4,f:false,k:'duda'},{id:'decision',n:'Decisión',c:5,f:false,k:'acuerdo'}],
 people:[],meets:[m],notes:[],cur:m.id,created:Date.now(),lastBackup:0,orgs:[],places:[PLACE0],phr:[],acta:{firmas:false,aviso:true,avisoTxt:AVISO0,place:PLACE0}};
}
try{S=JSON.parse(localStorage.getItem('pautea_v1'))}catch(e){}
if(!S||!S.types||!S.meets||!S.meets.length||!S.notes)S=seed();
if(!S.meets.some(m=>m.id===S.cur))S.cur=S.meets[0].id;
S.orgs=Array.isArray(S.orgs)?S.orgs:[];S.places=Array.isArray(S.places)&&S.places.length?S.places:[PLACE0];S.phr=Array.isArray(S.phr)?S.phr:[];
S.acta=Object.assign({firmas:false,aviso:true,avisoTxt:AVISO0,place:S.places[0]},S.acta||{});
S.types.forEach(t=>{if(!t.k)t.k=KDEF[t.id]||(t.f?'tarea':'nota')});
S.meets.forEach(m=>{if(m.place===undefined)m.place=S.acta.place;['org','prevT','prevD','nextD','nextT','obs'].forEach(k=>{if(typeof m[k]!=='string')m[k]=''})});
const save=()=>{try{localStorage.setItem('pautea_v1',JSON.stringify(S))}catch(e){}};
const T=id=>S.types.find(t=>t.id===id)||{n:'?',c:0,f:false};
const M=id=>S.meets.find(m=>m.id===id);
let ui={dsel:{},tab:'rec',metaOpen:false,type:'nota',draft:{x:'',d:'',r:''},savedOpen:true,sheet:null,toast:'',f:{type:'',who:'',state:'',month:''}};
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
 h+= ui.tab==='rec'?`<div class="bar"><button class="mic ${ui.listening?'rec':''}" onclick="dictar()" title="Dictar">${ui.listening?'⏹':'🎤'}</button><button class="ok" onclick="accept()">Aceptar</button><button class="act" onclick="openActa([S.cur])">⬇ Acta</button></div>`:'';
 h+=`<div class="menu">${[['rec','📝','Reunión'],['dash','📊','Dashboard'],['set','⚙️','Ajustes']].map(([k,i,n])=>`<button class="${ui.tab===k?'on':''}" onclick="go('${k}')"><b>${i}</b>${n}</button>`).join('')}</div>`;
 if(ui.sheet)h+=`<div class="shade" onclick="if(event.target===this)closeSheet()"><div class="sheet">${sheetV()}</div></div>`;
 if(ui.toast)h+=`<div class="toast"><span>${esc(ui.toast)}</span>${ui.undo?'<button onclick="doUndo()">Deshacer</button>':''}</div>`;
 const mainScroll=$('#main')?$('#main').scrollTop:0;
 $('#app').innerHTML=h;
 if($('#main'))$('#main').scrollTop=mainScroll;
 if(id&&$('#'+id)){$('#'+id).focus();try{$('#'+id).setSelectionRange(pos,pos)}catch(e){}}
 fitPhr();
}
const go=k=>{ui.tab=k;render()};
function recV(){
 const m=M(S.cur);const tp=T(ui.type);
 let h=`<div class="rec2"><div class="colL"><div class="meet" onclick="ui.metaOpen=!ui.metaOpen;render()"><div style="display:flex;justify-content:space-between"><b>${esc(m.name||'Reunión sin título')} ✎</b><span>${ui.metaOpen?'▴':'▾'}</span></div>${fmt(m.date)} · ${m.att.length} asistente${m.att.length==1?'':'s'}${orgName(m.org)?' · '+esc(orgName(m.org)):''}</div>`;
 if(ui.metaOpen){
  h+=`<div class="meetbody"><label>Nombre</label><input id="mn" value="${esc(m.name)}" placeholder="Reunión sin título" oninput="M(S.cur).name=this.value;save()">
  <label>Fecha de la reunión</label><input id="md" type="date" value="${m.date}" onchange="M(S.cur).date=this.value;save();render()">
  <label>Organización</label><select id="mo" onchange="M(S.cur).org=this.value;save();render()"><option value="">Elegir…</option>${S.orgs.map(o=>`<option value="${o.id}" ${m.org===o.id?'selected':''}>${esc(o.n)}</option>`).join('')}</select>${S.orgs.length?'':'<div class="muted">Crea tus organizaciones en Ajustes.</div>'}
  <label>Lugar</label><input id="mp" list="pl" value="${esc(m.place)}" oninput="M(S.cur).place=this.value;save()"><datalist id="pl">${S.places.map(p=>`<option value="${esc(p)}">`).join('')}</datalist>
  <label>Asistentes</label><div class="chips">${m.att.map(p=>`<button class="on" onclick="rmAtt('${esc(p)}')">${esc(p)} ✕</button>`).join('')}</div>
  <input id="ma" placeholder="Escribe un nombre y busca en el banco…" oninput="ui.attq=this.value;render()" value="${esc(ui.attq||'')}" onkeydown="if(event.key==='Enter')addAtt(this.value)">
  <div class="sug">${sug().map(p=>`<button onclick="addAtt('${esc(p)}')">+ ${esc(p)}</button>`).join('')}${ui.attq&&!S.people.some(p=>p.toLowerCase()===ui.attq.toLowerCase())?`<button onclick="addAtt(ui.attq)">+ Agregar “${esc(ui.attq)}”</button>`:''}</div>
  <label>Reunión anterior (opcional)</label><div class="row"><input id="mpt" placeholder="Nombre" value="${esc(m.prevT)}" oninput="M(S.cur).prevT=this.value;save()"><input id="mpd" type="date" value="${m.prevD}" onchange="M(S.cur).prevD=this.value;save()"></div>
  <label>Próxima reunión (opcional)</label><div class="row"><input id="mnd" type="date" value="${m.nextD}" onchange="M(S.cur).nextD=this.value;save()"><input id="mnt" inputmode="numeric" maxlength="5" placeholder="HH:MM (24 h)" value="${esc(m.nextT)}" oninput="hora24(this);M(S.cur).nextT=this.value;save()"></div>
  <label>Observaciones (máx. 300 caracteres)</label><textarea id="mob" rows="3" maxlength="300" oninput="M(S.cur).obs=this.value;save()">${esc(m.obs)}</textarea>
  <div class="chips"><button onclick="newMeet()">＋ Nueva reunión</button><button onclick="sheet('pick')">Cambiar de reunión</button></div></div>`;
 }
 h+=`<div class="chips">${S.types.map(t=>`<span class="chip"><button class="${t.id===ui.type?'on':''}" onclick="ui.type='${t.id}';render()">${esc(t.n)} <span class="ed" onclick="event.stopPropagation();sheet('type','${t.id}')">✎</span></button></span>`).join('')}</div>`;
 h+=phrV();
 h+=`<div class="card new">${tag(ui.type)}<textarea id="dx" rows="6" placeholder="Escribe aquí…" oninput="ui.draft.x=this.value;cur(this)" onkeyup="cur(this)" onclick="cur(this)" onselect="cur(this)">${esc(ui.draft.x)}</textarea>`;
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
function newMeet(){const m=mkMeet();S.meets.push(m);S.cur=m.id;ui.metaOpen=true;save();render()}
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
 ui.draft={x:'',d:'',r:''};ui.cs=ui.ce=null;save();toast('Guardado ✔');setTimeout(()=>{const t=$('#dx');t&&t.focus()},50)}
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
 h+=ms.map(m=>`<div class="mh"><label class="sel"><input type="checkbox" ${ui.dsel[m.id]?'checked':''} onchange="dsel('${m.id}',this.checked)"> ${esc(m.name||'Reunión sin título')} · ${fmt(m.date)}</label></div><div class="muted">👥 ${esc(m.att.join(', ')||'sin asistentes')}</div>`+L.filter(n=>n.m===m.id).map(n=>`<div class="li"><div>${tag(n.t)}<br>${esc(n.x)}${n.r||n.d?`<div class="${isLate(n)?'late':'muted'}">${n.r?'👤 '+esc(n.r):''} ${n.d?'· 📅 '+fmt(n.d)+(isLate(n)?' vencida':''):''}</div>`:''}</div>${T(n.t).f?`<input type="checkbox" ${n.done?'checked':''} onchange="tog('${n.id}')">`:''}</div>`).join('')).join('')||'<p class="muted">Sin resultados.</p>';
 const ns=selMeets().length;
 h+=`<div class="chips" style="margin-top:14px"><button onclick="dselAll(${ms.length?1:0})">Seleccionar todas</button><button onclick="ui.dsel={};render()">Quitar selección</button></div><button class="ok" style="width:100%;height:48px;margin-top:6px" ${ns?'':'disabled'} onclick="openActa(selMeets())">⬇ Descargar acta${ns?' ('+ns+')':''}</button><div class="muted">Marca una o más reuniones para descargar el acta (Word, PDF, Excel o CSV).</div>`;
 window._dms=ms.map(m=>m.id);
 return h;
}
const isLate=n=>T(n.t).f&&!n.done&&n.d&&n.d<today;
function tog(id){const n=S.notes.find(x=>x.id===id);n.done=!n.done;save();render()}
/* ajustes */
function setV(){
 let h=`<div class="mh" style="margin-top:0">Tipos de anotación</div><div class="tlist">${S.types.map((t,i)=>`<div class="li"><div>${tag(t.id)} ${t.f?'<span class="muted">pide fecha y responsable</span>':''}</div><div style="display:flex;gap:4px"><button onclick="mv(${i},-1)">▲</button><button onclick="mv(${i},1)">▼</button><button onclick="sheet('type','${t.id}')">✎</button></div></div>`).join('')}</div><div class="chips"><button onclick="sheet('type','')">＋ Agregar tipo</button></div>`;
 h+=`<div class="mh">Banco de asistentes</div><div class="chips">${S.people.map((p,i)=>`<button onclick="sheet('person',${i})">${esc(p)} ✎</button>`).join('')}<button onclick="sheet('person',-1)">＋ Agregar</button></div>`;
 h+=setActaV();
 h+=`<div class="mh">Respaldo</div><div class="chips"><button onclick="exportBackup()">💾 Guardar respaldo</button><button onclick="$('#file').click()">📂 Importar respaldo</button></div><p class="muted">Último respaldo: ${S.lastBackup?new Date(S.lastBackup).toLocaleDateString('es-CL'):'nunca'}. Todo queda guardado en tu equipo y funciona sin internet.</p><div id="clm-host"></div>`;
 return h;
}
/* ---------- acta, organizaciones, lugares y frases ---------- */
const p2=n=>String(n).padStart(2,'0');
const orgName=id=>{const o=S.orgs.find(x=>x.id===id);return o?o.n:''};
const slug=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'reunion';
const cur=el=>{ui.cs=el.selectionStart;ui.ce=el.selectionEnd};
function hora24(el){const d=el.value.replace(/\D/g,'').slice(0,4);el.value=d.length>2?d.slice(0,2)+':'+d.slice(2):d}
const phrApplies=()=>S.phr.map((p,i)=>({p,i})).filter(o=>!o.p.ts.length||o.p.ts.includes(ui.type)).sort((a,b)=>(b.p.u||0)-(a.p.u||0)||a.i-b.i).map(o=>o.p);
function phrV(){
 const l=phrApplies();
 return`<div class="muted" style="margin-top:6px">Frases para <b>${esc(T(ui.type).n)}</b></div><div class="phr" id="phr">${l.map(p=>`<button class="pc" onmousedown="event.preventDefault()" onclick="usePhr('${p.id}')">${esc(p.x)}</button>`).join('')}<button class="pm" onmousedown="event.preventDefault()" onclick="sheet('phr')" style="display:none">＋ Frases</button></div>`}
function fitPhr(){
 const c=$('#phr');if(!c)return;const ch=[...c.querySelectorAll('.pc')],mo=c.querySelector('.pm');if(!mo)return;
 if(!ch.length){mo.style.display='';mo.textContent='＋ Agregar frases';return}
 mo.style.display='none';
 const tops=[...new Set(ch.map(b=>b.offsetTop))].sort((a,b)=>a-b);
 if(tops.length<=2)return;
 const lim=tops[1];let vis=ch.filter(b=>b.offsetTop<=lim),hid=ch.length-vis.length;
 ch.forEach(b=>{if(b.offsetTop>lim)b.style.display='none'});
 mo.style.display='';mo.textContent='＋'+hid+' más';
 while(mo.offsetTop>lim&&vis.length>1){vis.pop().style.display='none';hid++;mo.textContent='＋'+hid+' más'}
}
function usePhr(id,txt){
 const p=id?S.phr.find(x=>x.id===id):null,text=p?p.x:txt;if(!text)return;
 if(p){p.u=(p.u||0)+1;save()}
 const v=ui.draft.x,s=ui.cs==null?v.length:Math.min(ui.cs,v.length),e=ui.ce==null?s:Math.min(Math.max(ui.ce,s),v.length);
 const pre=v.slice(0,s),post=v.slice(e),add=(pre&&!/\s$/.test(pre)?' ':'')+text+(post&&/^\s/.test(post)?'':' ');
 ui.draft.x=pre+add+post;ui.cs=ui.ce=(pre+add).length;ui.sheet=null;render();
 const t=$('#dx');if(t){t.focus();try{t.setSelectionRange(ui.cs,ui.cs)}catch(e){}}
}
function sugPhr(){const c={};S.notes.forEach(n=>{const w=n.x.trim().split(/\s+/).slice(0,3).join(' ').replace(/[.,;:]+$/,'');if(w.split(' ').length>=2)c[w]=(c[w]||0)+1});
 return Object.entries(c).filter(([w,k])=>k>=3&&!S.phr.some(p=>p.x.toLowerCase()===w.toLowerCase())).sort((a,b)=>b[1]-a[1]).slice(0,5).map(a=>a[0])}
function addSug(j){const w=sugPhr()[j];if(!w)return;S.phr.push({id:uid(),x:w,ts:[],u:0});save();render()}
function sugBox(){const sg=sugPhr();return sg.length?`<div class="muted">Sugeridas, por lo que más repites:</div><div class="chips">${sg.map((w,j)=>`<button onclick="addSug(${j})">＋ ${esc(w)}</button>`).join('')}</div>`:''}
function phrMoreSheet(){
 const l=phrApplies();
 return`<h3>Frases para ${esc(T(ui.type).n)}</h3><div class="chips">${l.map(p=>`<button class="pc" onclick="usePhr('${p.id}')">${esc(p.x)}</button>`).join('')||'<span class="muted">Aún no hay frases para este tipo.</span>'}</div>${sugBox()}<div class="row" style="margin-top:10px"><button style="height:48px" onclick="ui.sheet=null;go('set')">Editar frases</button><button class="ok" style="height:48px" onclick="closeSheet()">Cerrar</button></div>`}
function phraseSheet(i){
 const p=i>=0?S.phr[i]:null,e=ui.tmp||(ui.tmp={x:p?p.x:'',ts:p?[...p.ts]:[]});
 return`<h3>${p?'Editar frase':'Nueva frase'}</h3><label>Frase (máx. 80 caracteres)</label><input id="px" maxlength="80" value="${esc(e.x)}" oninput="ui.tmp.x=this.value"><label>Se muestra en</label><div class="chips"><button class="${e.ts.length?'':'on'}" onclick="ui.tmp.ts=[];render()">Todos los tipos</button>${S.types.map(t=>`<button class="${e.ts.includes(t.id)?'on':''}" onclick="tgT('${t.id}')">${esc(t.n)}</button>`).join('')}</div><div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e;${p?'':'display:none'}" onclick="S.phr.splice(${i},1);save();closeSheet()">Borrar</button><button class="ok" style="height:48px" onclick="savePhrase(${i})">Aceptar</button></div>`}
function tgT(id){const a=ui.tmp.ts,k=a.indexOf(id);if(k>=0)a.splice(k,1);else a.push(id);render()}
function savePhrase(i){const x=(ui.tmp.x||'').trim().replace(/\s+/g,' ').slice(0,80);if(!x){toast('Escribe la frase');return}
 if(i>=0)Object.assign(S.phr[i],{x,ts:ui.tmp.ts});else S.phr.push({id:uid(),x,ts:ui.tmp.ts,u:0});save();closeSheet()}
/* organizaciones, lugares */
function orgSheet(i){
 const o=i>=0?S.orgs[i]:null,e=ui.tmp||(ui.tmp={n:o?o.n:'',logo:o?o.logo:null});
 return`<h3>${o?'Editar organización':'Nueva organización'}</h3><label>Nombre</label><input id="on" maxlength="80" value="${esc(e.n)}" oninput="ui.tmp.n=this.value"><label>Logo (opcional)</label>${e.logo?`<div><img src="${e.logo.d}" style="max-height:48px;max-width:100%" alt="Logo"> <button onclick="ui.tmp.logo=null;render()">Quitar logo</button></div>`:''}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onchange="loadLogo(this)"><div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e;${o?'':'display:none'}" onclick="delOrg(${i})">Borrar</button><button class="ok" style="height:48px" onclick="saveOrg(${i})">Aceptar</button></div>`}
function loadLogo(inp){
 const f=inp.files&&inp.files[0];if(!f)return;if(f.size>3e6){toast('Imagen muy grande (máx. 3 MB).');return}
 const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const w0=im.naturalWidth||im.width||160,h0=im.naturalHeight||im.height||160,k=Math.min(1,160/h0,480/w0),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w0*k));c.height=Math.max(1,Math.round(h0*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);ui.tmp.logo={d:c.toDataURL('image/png'),w:c.width,h:c.height};render()};im.onerror=()=>toast('No pude leer la imagen.');im.src=rd.result};rd.readAsDataURL(f)}
function saveOrg(i){const n=(ui.tmp.n||'').trim().replace(/\s+/g,' ');if(!n){toast('Falta el nombre');return}
 if(S.orgs.some((o,j)=>j!==i&&o.n.toLowerCase()===n.toLowerCase())){toast('Esa organización ya existe');return}
 if(i>=0)Object.assign(S.orgs[i],{n,logo:ui.tmp.logo||null});else S.orgs.push({id:uid(),n,logo:ui.tmp.logo||null});save();closeSheet()}
function delOrg(i){if(S.meets.some(m=>m.org===S.orgs[i].id)){toast('Hay reuniones con esta organización. Cámbialas antes de borrarla.');return}S.orgs.splice(i,1);save();closeSheet()}
function placeSheet(i){const e=ui.tmp||(ui.tmp={v:i>=0?S.places[i]:''});
 return`<h3>${i>=0?'Editar lugar':'Nuevo lugar'}</h3><input id="pv" maxlength="120" value="${esc(e.v)}" oninput="ui.tmp.v=this.value"><div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e;${i>=0&&S.places.length>1?'':'display:none'}" onclick="delPlace(${i})">Borrar</button><button class="ok" style="height:48px" onclick="savePlace(${i})">Aceptar</button></div>`}
function savePlace(i){const v=(ui.tmp.v||'').trim().replace(/\s+/g,' ');if(!v){toast('Escribe el lugar');return}
 if(S.places.some((p,j)=>j!==i&&p.toLowerCase()===v.toLowerCase())){toast('Ese lugar ya existe');return}
 if(i>=0){if(S.acta.place===S.places[i])S.acta.place=v;S.places[i]=v}else S.places.push(v);save();closeSheet()}
function delPlace(i){const v=S.places[i];S.places.splice(i,1);if(S.acta.place===v)S.acta.place=S.places[0];save();closeSheet()}
function setActaV(){
 return`<div class="mh">Organizaciones y logos</div><div class="chips">${S.orgs.map((o,i)=>`<button onclick="sheet('org',${i})">${o.logo?`<img src="${o.logo.d}" height="18" style="vertical-align:middle" alt=""> `:''}${esc(o.n)} ✎</button>`).join('')}<button onclick="sheet('org',-1)">＋ Agregar</button></div>
 <div class="mh">Lugares</div><div class="chips">${S.places.map((p,i)=>`<button onclick="sheet('place',${i})">${esc(p)} ✎</button>`).join('')}<button onclick="sheet('place',-1)">＋ Agregar</button></div>
 <div class="mh">Frases frecuentes</div><div class="chips">${S.phr.map((p,i)=>`<button onclick="sheet('phrase',${i})">${esc(p.x)} ✎</button>`).join('')}<button onclick="sheet('phrase',-1)">＋ Agregar</button></div>${sugBox()}
 <div class="mh">Acta</div><label>Lugar por defecto (reuniones nuevas)</label><select onchange="S.acta.place=this.value;save()">${S.places.map(p=>`<option ${S.acta.place===p?'selected':''}>${esc(p)}</option>`).join('')}</select>
 <div class="sw"><span>Espacios para firmas (por defecto)</span><input type="checkbox" ${S.acta.firmas?'checked':''} onchange="S.acta.firmas=this.checked;save()"></div>
 <div class="sw"><span>Aviso de aceptación al pie</span><input type="checkbox" ${S.acta.aviso?'checked':''} onchange="S.acta.aviso=this.checked;save()"></div>
 <textarea id="avt" rows="3" maxlength="300" oninput="S.acta.avisoTxt=this.value;save()">${esc(S.acta.avisoTxt)}</textarea><div class="chips"><button onclick="S.acta.avisoTxt=AVISO0;save();render()">Restablecer texto</button></div>`}
/* descarga del acta */
const selMeets=()=>Object.keys(ui.dsel).filter(k=>ui.dsel[k]&&M(k));
function dsel(id,v){ui.dsel[id]=v;render()}
function dselAll(){(window._dms||[]).forEach(id=>ui.dsel[id]=true);render()}
function openActa(ids){ids=(ids||[]).filter(M);if(!ids.length){toast('Marca al menos una reunión.');return}ui.actaSel=ids;ui.actaOpt={firmas:!!S.acta.firmas};sheet('acta')}
function actaSheet(){
 const ids=(ui.actaSel||[]).filter(M),need=ids.filter(id=>!M(id).org),nm=id=>esc(M(id).name||'Reunión sin título'),d=need.length?'disabled':'';
 return`<h3>Descargar acta</h3><p class="muted">${ids.map(nm).join(' · ')}</p>`+
 need.map(id=>`<label>Organización de «${nm(id)}» (obligatoria)</label><select onchange="M('${id}').org=this.value;save();render()"><option value="">Elegir…</option>${S.orgs.map(o=>`<option value="${o.id}">${esc(o.n)}</option>`).join('')}</select>`).join('')+
 (need.length&&!S.orgs.length?`<p class="muted">Aún no tienes organizaciones. <button onclick="ui.sheet=null;go('set')">Crear en Ajustes</button></p>`:'')+
 `<div class="sw"><span>Incluir espacios para firmas</span><input type="checkbox" ${ui.actaOpt.firmas?'checked':''} onchange="ui.actaOpt.firmas=this.checked"></div>
 <div class="row"><button class="ok" style="height:48px" ${d} onclick="doActa('docx')">Word</button><button class="ok" style="height:48px" ${d} onclick="doActa('pdf')">PDF</button></div>
 <div class="row" style="margin-top:6px"><button class="ok" style="height:48px" ${d} onclick="doActa('xlsx')">Excel (.xlsx)</button><button class="ok" style="height:48px" ${d} onclick="doActa('csv')">CSV</button></div>`+
 (ids.length>1?'<p class="muted">Para subirla al Semáforo, descarga el Word de una reunión por vez.</p>':'')+`<button style="width:100%;margin-top:8px" onclick="closeSheet()">Cerrar</button>`}
function buildModel(ids,opt){
 const n=new Date(),ver=n.getFullYear()+'/'+p2(n.getMonth()+1)+'/'+p2(n.getDate())+' '+p2(n.getHours())+':'+p2(n.getMinutes());
 return{items:ids.map(id=>{const m=M(id),o=S.orgs.find(x=>x.id===m.org);
  return{meet:{title:m.name,date:m.date,org:o?o.n:'',logo:o&&o.logo?o.logo:null,place:m.place,att:m.att,prevT:m.prevT,prevD:m.prevD,nextD:m.nextD,nextT:/^([01]\d|2[0-3]):[0-5]\d$/.test(m.nextT)?m.nextT:'',obs:m.obs},
   notes:S.notes.filter(x=>x.m===id).map(x=>{const t=T(x.t);return{kind:t.k||'nota',type:t.n,text:x.x,resp:x.r,date:x.d,state:t.f?(x.done?'Hecho':isLate(x)?'Vencido':'Pendiente'):''}})}}),
  opts:{firmas:!!opt.firmas,aviso:!!S.acta.aviso,avisoTxt:S.acta.avisoTxt,version:ver}}}
function printHtml(h){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('No se pudo abrir la impresión. Descarga el Word.')}setTimeout(()=>f.remove(),120000)};f.srcdoc=h;document.body.appendChild(f)}
async function doActa(fmt){
 const ids=(ui.actaSel||[]).filter(M);if(!ids.length)return;
 if(ids.some(id=>!M(id).org)){toast('Falta la organización.');return}
 const model=buildModel(ids,ui.actaOpt||{}),base='acta-'+(ids.length==1?slug(M(ids[0]).name||'reunion')+'-'+M(ids[0]).date:'reuniones-'+today);
 if(fmt==='pdf'){closeSheet();printHtml(PActa.html(model));toast('En la impresión, elige «Guardar como PDF».');return}
 const T0={docx:['application/vnd.openxmlformats-officedocument.wordprocessingml.document',()=>PActa.docx(model)],xlsx:['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',()=>PActa.xlsx(model)],csv:['text/csv;charset=utf-8',()=>PActa.csv(model)]}[fmt];
 const name=base+'.'+fmt,r=await CLGuardar.guardar(new Blob([T0[1]()],{type:T0[0]}),name,{titulo:'Acta Pautea'});
 closeSheet();toast(r==='cancelado'?'No se guardó el acta.':'Acta lista: '+name+' (revisa Descargas)')}

function mv(i,d){const j=i+d;if(j<0||j>=S.types.length)return;[S.types[i],S.types[j]]=[S.types[j],S.types[i]];save();render()}
/* hojas */
function sheet(k,a){ui.sheet={k,a};ui.tmp=null;render()}
function closeSheet(){ui.sheet=null;render()}
function sheetV(){
 const {k,a}=ui.sheet;
 if(k==='info')return`<h3>Cómo funciona</h3><p>• Escribe de inmediato: el recuadro ya está listo.<br>• Elige el tipo; Compromiso y Tarea piden fecha comprometida y responsable.<br>• Nombre, fecha y asistentes de la reunión se pueden llenar antes o después.<br>• ✎ edita tipos y apuntes. En Ajustes ordenas y agregas tipos.<br>• Dashboard filtra por tipo, fecha, asistente y estado.<br>• Dictado: toca 🎤 (con internet; sin internet usa el micrófono del teclado).<br>• Respaldo: guárdalo cada semana en Ajustes; la app te avisa.<br>• ⬇ Acta (Reunión y Dashboard) descarga el acta en Word, PDF, Excel o CSV. El Word se puede subir a “Reuniones” del Semáforo (una reunión por vez).<br>• Frases: toca una bajo los tipos para escribirla; las creas en Ajustes.</p><button class="ok" style="width:100%;height:48px" onclick="closeSheet()">Aceptar</button>`;
 if(k==='pick')return`<h3>Cambiar de reunión</h3>${S.meets.slice().reverse().map(m=>`<div class="li"><div><b>${esc(m.name||'Reunión sin título')}</b><br><span class="muted">${fmt(m.date)}</span></div><button onclick="S.cur='${m.id}';ui.sheet=null;render()">Abrir</button></div>`).join('')}<button style="width:100%;margin-top:8px" onclick="closeSheet()">Cerrar</button>`;
 if(k==='note'){const n=S.notes.find(x=>x.id===a);const e=ui.tmp||(ui.tmp={...n});const f=T(e.t).f;
  return`<h3>Editar apunte</h3><label>Tipo</label><div class="chips">${S.types.map(t=>`<button class="${e.t===t.id?'on':''}" onclick="ui.tmp.t='${t.id}';render()">${esc(t.n)}</button>`).join('')}</div>
  <label>Texto</label><textarea id="ex" rows="5" oninput="ui.tmp.x=this.value">${esc(e.x)}</textarea>
  ${f?`<label>Fecha comprometida</label><input id="ed" type="date" value="${e.d}" onchange="ui.tmp.d=this.value"><label>Responsable</label><input id="er" list="pp2" value="${esc(e.r)}" oninput="ui.tmp.r=this.value"><datalist id="pp2">${allPeople().map(p=>`<option value="${esc(p)}">`).join('')}</datalist>`:''}
  <div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e" onclick="delNote('${a}')">Borrar</button><button class="ok" style="height:48px" onclick="saveNote('${a}')">Aceptar</button></div>`}
 if(k==='type'){const t=a?S.types.find(x=>x.id===a):null;const e=ui.tmp||(ui.tmp=t?{...t}:{id:'',n:'',c:1,f:false,k:'nota'});
  return`<h3>${t?'Editar tipo':'Nuevo tipo'}</h3><label>Nombre</label><input id="tn" value="${esc(e.n)}" oninput="ui.tmp.n=this.value"><label>Color</label><div class="dots">${COLORS.map((c,i)=>`<span class="${e.c===i?'sel':''}" style="background:${c}" onclick="ui.tmp.c=${i};render()"></span>`).join('')}</div>
  <div class="sw"><span>Pide fecha comprometida y responsable</span><input type="checkbox" ${e.f?'checked':''} onchange="ui.tmp.f=this.checked"></div>
  <label>En el acta se imprime como</label><select onchange="ui.tmp.k=this.value">${Object.keys(KN).map(k=>`<option value="${k}" ${(e.k||'nota')===k?'selected':''}>${KN[k]}</option>`).join('')}</select>
  <div class="row"><button style="height:48px;color:#b3261e;${t?'':'display:none'}" onclick="delType('${a}')">Borrar</button><button class="ok" style="height:48px" onclick="saveType('${a||''}')">Aceptar</button></div>`}
 if(k==='person'){const nm=a>=0?S.people[a]:'';const e=ui.tmp||(ui.tmp={v:nm});
  return`<h3>${a>=0?'Editar asistente':'Nuevo asistente'}</h3><input id="pn" value="${esc(e.v)}" oninput="ui.tmp.v=this.value"><div class="row" style="margin-top:12px"><button style="height:48px;color:#b3261e;${a>=0?'':'display:none'}" onclick="S.people.splice(${a},1);save();closeSheet()">Borrar</button><button class="ok" style="height:48px" onclick="savePerson(${a})">Aceptar</button></div>`}
 if(k==='acta')return actaSheet();
 if(k==='org')return orgSheet(a);
 if(k==='place')return placeSheet(a);
 if(k==='phrase')return phraseSheet(a);
 if(k==='phr')return phrMoreSheet();
 if(k==='export'){const lines=S.notes.filter(n=>T(n.t).f&&!n.done&&n.d).map(n=>`${n.d} | ${T(n.t).n} | ${n.x} | ${n.r||'-'} | ${M(n.m).name||'Reunión'}`).join('\n');
  return`<h3>Texto para el Semáforo</h3><p class="muted">Compromisos y tareas pendientes con fecha. Cópialo y pégalo en “Importar” del Semáforo. El Semáforo crea los eventos en Calendar cuando tengas internet.</p><textarea rows="8" readonly onclick="this.select()">${esc(lines)}</textarea><button class="ok" style="width:100%;height:48px;margin-top:8px" onclick="closeSheet()">Aceptar</button>`}
 if(k==='backup')return`<h3>Respaldo</h3><p class="muted">En la app instalada será un archivo. Aquí, texto para copiar.</p><textarea rows="8" readonly onclick="this.select()">${esc(JSON.stringify(S))}</textarea><button class="ok" style="width:100%;height:48px;margin-top:8px" onclick="closeSheet()">Aceptar</button>`;
 return'';
}
function saveNote(id){const n=S.notes.find(x=>x.id===id);const e=ui.tmp;n.t=e.t;n.x=e.x.trim()||n.x;if(T(e.t).f){n.d=e.d;n.r=(e.r||'').trim();if(n.r)addPersonBank(n.r)}else{n.d='';n.r=''}save();closeSheet();toast('Cambios guardados ✔')}
function delNote(id){const idx=S.notes.findIndex(x=>x.id===id);const n=S.notes[idx];S.notes.splice(idx,1);save();closeSheet();toast('Apunte borrado',()=>{S.notes.splice(Math.min(idx,S.notes.length),0,n)})}
function saveType(id){const e=ui.tmp;if(!e.n.trim()){toast('Falta el nombre');return}if(id){Object.assign(S.types.find(t=>t.id===id),{n:e.n.trim(),c:e.c,f:e.f,k:e.k||'nota'})}else S.types.push({id:'t'+uid(),n:e.n.trim(),c:e.c,f:e.f,k:e.k||'nota'});save();closeSheet()}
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
 const KS=['nota','duda','acuerdo','tarea'];types.forEach(t=>{const o=d.types.find(y=>str(y.id,40)===t.id)||{};t.k=KS.includes(o.k)?o.k:(KDEF[t.id]||(t.f?'tarea':'nota'))});
 const png=/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/;
 const orgs=(Array.isArray(d.orgs)?d.orgs:[]).slice(0,200).map(o=>({id:str(o.id,40),n:str(o.n,80),logo:o.logo&&png.test(o.logo.d||'')&&o.logo.d.length<700000?{d:o.logo.d,w:Math.max(1,o.logo.w|0),h:Math.max(1,o.logo.h|0)}:null})).filter(o=>o.id&&o.n);
 const oid=new Set(orgs.map(o=>o.id));
 const places=(Array.isArray(d.places)?d.places:[]).slice(0,100).map(x=>str(x,120)).filter(Boolean);if(!places.length)places.push(PLACE0);
 const phr=(Array.isArray(d.phr)?d.phr:[]).slice(0,300).map(p=>({id:str(p.id,40)||uid(),x:str(p.x,80),ts:(Array.isArray(p.ts)?p.ts:[]).map(v=>str(v,40)).filter(v=>tid.has(v)),u:Math.max(0,p.u|0)})).filter(p=>p.x);
 const ac=d.acta||{};const acta={firmas:!!ac.firmas,aviso:ac.aviso!==false,avisoTxt:str(ac.avisoTxt??AVISO0,300),place:str(ac.place||places[0],120)};
 const meets=d.meets.slice(0,5000).map(m=>({id:str(m.id,40),name:str(m.name,200),date:/^\d{4}-\d{2}-\d{2}$/.test(m.date)?m.date:today,att:(Array.isArray(m.att)?m.att:[]).slice(0,100).map(x=>str(x,80)),org:oid.has(m.org)?m.org:'',place:m.place===undefined?acta.place:str(m.place,120),prevT:str(m.prevT,120),prevD:/^\d{4}-\d{2}-\d{2}$/.test(m.prevD)?m.prevD:'',nextD:/^\d{4}-\d{2}-\d{2}$/.test(m.nextD)?m.nextD:'',nextT:/^\d{2}:\d{2}$/.test(m.nextT)?m.nextT:'',obs:str(m.obs,300)})).filter(m=>m.id);
 if(!meets.length)throw new Error('Sin reuniones');
 const mid=new Set(meets.map(m=>m.id));
 const notes=d.notes.slice(0,50000).map(n=>({id:str(n.id,40),m:str(n.m,40),t:tid.has(n.t)?n.t:types[0].id,x:str(n.x),d:/^\d{4}-\d{2}-\d{2}$/.test(n.d)?n.d:'',r:str(n.r,80),done:!!n.done})).filter(n=>n.id&&mid.has(n.m));
 return{types,people:(Array.isArray(d.people)?d.people:[]).slice(0,500).map(x=>str(x,80)),meets,notes,cur:mid.has(d.cur)?d.cur:meets[0].id,created:+d.created||Date.now(),lastBackup:+d.lastBackup||0,orgs,places,phr,acta}}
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
