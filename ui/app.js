'use strict';
const $=s=>document.querySelector(s), main=$('#content');
const views={
 home:['Resumen','M3 11 12 3l9 8v9H3z M9 20v-7h6v7'],
 apps:['Aplicaciones','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
 map:['Destinos','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3Q4 12 12 21Q20 12 12 3'],
 history:['Historial','M4 19V9M10 19V4M16 19v-6M22 19V7'],
 alerts:['Cuarentena','M12 2 21 6v6q0 6-9 10-9-4-9-10V6zM12 7v6m0 3v.5'],
 files:['Archivos','M3 6h7l2 2h9v12H3zM3 9V4h7l2 2'],
 settings:['Ajustes','M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M8 4h4v4H8zM13 10h4v4h-4zM6 16h4v4H6z']
};
const modes=['Desactivada','Inteligente','Permanente'];
const state={view:'home',app:0,period:'today',filter:'',offset:0,path:''};
let data,settings={},revision=0,search='',timer;
const native=window.__TAURI__?.core;
function esc(v){return String(v??'').replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'}[c]))}
function bytes(v=0){let n=Number(v),i=0;while(n>=1000&&i<5){n/=1000;i++}return n.toLocaleString('es-ES',{maximumFractionDigits:i?2:0})+' '+['B','KB','MB','GB','TB','PB'][i]}
const date=t=>t?new Date(Number(t)*1000).toLocaleString('es-ES',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Sin actualizar';
const country=c=>{try{return c?new Intl.DisplayNames(['es'],{type:'region'}).of(c):'Sin determinar'}catch{return 'Sin determinar'}};
const total=r=>r.rx+r.tx;
const sum=(arr,k)=>arr.reduce((s,v)=>s+v[k],0);
const empty=t=>`<div class="empty">${esc(t)}</div>`;
const row=(a,b)=>`<div class="between">${a}${b}</div>`;
const title=(t,extra='')=>row(`<h2>${t}</h2>`,extra);
const go=(target,label,app=0)=>`<button class="link" data-view="${target}" data-id="${app}">${esc(label)}</button>`;
const split=(rx,tx,m=rx+tx)=>`<div class="bar"><i style="width:${100*rx/(m||1)}%"></i><i style="width:${100*tx/(m||1)}%"></i></div>`;
const amounts=(r)=>`<div class="inline"><strong class="blue">↓ ${bytes(r.rx)}</strong><strong class="green">↑ ${bytes(r.tx)}</strong></div>`;
const table=(head,rows)=>rows.length?`<div class="scroll"><table><thead><tr>${head.map(x=>`<th class="${x.startsWith('#')?'num':''}">${x.replace(/^#/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:empty('Sin registros en este período');
function pages(list){return state.offset||list.length===80?`<div class="space between"><button data-step="-80" ${!state.offset?'disabled':''}>Anterior</button><small>Desde el registro ${state.offset+1}</small><button data-step="80" ${list.length<80?'disabled':''}>Siguiente</button></div>`:''}
function speed(){
 const d=data.samples,byTime=Object.fromEntries(d.map(s=>[s.ts,s]));
 const max=Math.max(1,...d.flatMap(x=>[x.rx,x.tx]));
 function path(k){return Array.from({length:60},(_,i)=>(i?'L':'M')+i+','+(96-90*(byTime[data.now-59+i]?.[k]||0)/max)).join(' ')}
 return `<svg viewBox="0 0 59 100" preserveAspectRatio="none" class="chart" role="img" aria-label="Descarga y subida de los últimos 60 segundos"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="var(--blue)" stop-opacity=".26"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>
 <path d="M0 8H59M0 38H59M0 68H59M0 96H59" stroke="var(--line)" stroke-dasharray="3 4"/>
 <path d="${path('rx')}L59 100H0Z" fill="url(#fill)"/><path d="${path('rx')}" stroke="var(--blue)" stroke-width="2" fill="none"/>
 <path d="${path('tx')}" stroke="var(--green)" stroke-width="2" fill="none"/></svg>
 ${row('<small>Hace 60 s</small>',`<small>Pico · ${bytes(max===1?0:max)}/s</small>`)}`
}
function world(big=false){
 const list=data.countries||[],top=list.filter(r=>atlas.points[r.country]&&total(r)>0);
 const max=Math.max(1,...top.map(total));
 return `<svg class="map ${big?'large':''}" viewBox="0 0 720 308" role="img" aria-label="Países de las IP contactadas">
 <path fill="var(--blue)" opacity=".21" fill-rule="evenodd" stroke="var(--card)" stroke-width=".7" d="${atlas.path}"/>
 ${top.map(x=>{let [a,b]=atlas.points[x.country],r=4+Math.sqrt(total(x)/max)*9;return `<g><title>${esc(country(x.country))} · ${bytes(total(x))}</title><circle cx="${a}" cy="${b}" r="${r*1.8}" fill="var(--blue)" opacity=".19"/><circle cx="${a}" cy="${b}" r="${r}" fill="var(--blue)" stroke="var(--edge)" stroke-width="2"/></g>`}).join('')}</svg>`
}
function appTable(list){
 return table(['Aplicación','Ruta','#Recibido','#Enviado','#Total','Captura'],list.map(a=>`<tr data-app="${a.id}"><td><div class="appName"><span class="initial">${esc(a.name[0]?.toUpperCase())}</span>${go('apps',a.name,a.id)}</div>${a.blocked?'<b class="warn">Bloqueo solicitado</b>':''}</td><td>${esc(a.routes||'—')}</td><td class="num blue">${bytes(a.rx)}</td><td class="num green">${bytes(a.tx)}</td><td class="num"><b>${bytes(total(a))}</b></td><td><small>${modes[a.mode]}</small></td></tr>`))
}
function flowTable(){
 const list=data.flows||[];
 return `<section>${title('Conexiones','<small>Muestras agregadas por segundo</small>')}${table(['Fecha','Proceso','Destino','Protocolo','Ruta','#↓ / ↑'],list.map(r=>`<tr><td>${date(r.ts)}</td><td>${go('apps',r.name,r.app)}<br><small>PID ${r.pid} ${esc(r.service)}</small></td><td class="mono">${esc(r.ip)} : ${r.port}<br><small>${esc(country(r.country))}</small></td><td>${esc(r.proto)}<br><small>Local · ${esc(r.local)} : ${r.src}</small></td><td>${esc(r.route)}</td><td class="num"><span class="blue">${bytes(r.rx)}</span><br><span class="green">${bytes(r.tx)}</span></td></tr>`))}${pages(list)}</section>`
}
function home(){
 const internet=data.routes.filter(x=>['VPN','Directo','Sin determinar'].includes(x.route));
 const rx=sum(internet,'rx'),tx=sum(internet,'tx');
 const list=data.countries.filter(c=>c.country);
 const blocked=data.apps.filter(a=>a.blocked);
 return `<div class="grid"><section>${title('Consumo de Internet','<span class="tag">60 s en vivo</span>')}
 <div class="space big">${bytes(rx+tx)}</div>${amounts({rx,tx})}${speed()}</section>
 <section>${title('Destinos',go('map','Ver mapa →'))}${world()}${list.length?list.slice(0,3).map(c=>row(`<b>${esc(country(c.country))}</b>`,amounts(c))).join(''):'<p>Aún no hay destinos geolocalizados.</p>'}
 <small>IP Geolocation by DB-IP · Natural Earth</small></section></div>
 ${blocked.length?`<div class="note between"><b>${blocked.length} ${blocked.length===1?'aplicación':'aplicaciones'} con bloqueo solicitado</b>${go('alerts','Revisar →')}</div>`:''}
 <section>${title('Rutas de red', '<small>El túnel exterior y la red local se muestran aparte</small>')}
 <div class="inline space">${['VPN','Directo','Sin determinar','Local','Túnel'].map(k=>{let a=data.routes.find(x=>x.route===k);return `<div style="flex:1;min-width:90px"><small>${k}</small><h2>${bytes(a?total(a):0)}</h2></div>`}).join('')}</div></section>
 <section>${title('Aplicaciones',go('apps','Ver todas →'))}${appTable(data.apps.slice(0,6))}</section>
 <section>${title('Adaptadores','<small>Contadores del sistema, incluidos los túneles</small>')}${table(['Interfaz','Tipo','#Recibido','#Enviado'],data.interfaces.map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(a.route)}</td><td class="num">${bytes(a.rx)}</td><td class="num">${bytes(a.tx)}</td></tr>`))}</section>`
}

function apps(){
 let a=data.apps.find(x=>x.id===state.app);
 if(!a)return `<section>${title('Consumo por aplicación',`<input style="width:220px" id="search" placeholder="Buscar aplicación" aria-label="Buscar aplicación" value="${esc(search)}">`)}<div id="appList">${appTable(data.apps.filter(r=>r.path.toLowerCase().includes(search.toLowerCase())))}</div></section>${flowTable()}`;
 return `<section>${row(go('apps','← Aplicaciones'),`<span class="tag">${esc(a.routes)}</span>`)}<h2 class="space">${esc(a.name)}</h2><p class="mono">${esc(a.path)}</p>${amounts(a)}
 <div class="rule between"><div><b>Captura de paquetes</b><p>${['Se conservan las estadísticas y las conexiones.','Tras una alerta se capturan hasta cinco minutos de actividad observable.','Se guardan los paquetes atribuibles a este programa. El uso de disco puede ser elevado.'][a.mode]}</p></div>
 <select id="capture" aria-label="Captura de paquetes">${modes.map((m,i)=>`<option value="${i}" ${i===a.mode?'selected':''}>${m}</option>`).join('')}</select></div>
 <small>${esc(settings.pcap||'Linux · hasta 2048 bytes por paquete. Windows · requiere Npcap.')}</small>
 <div class="rule between"><button class="danger" data-action="${a.blocked?'restore':'block'}" data-id="${a.id}">${a.blocked?'Restaurar Internet':'Bloquear Internet'}</button>${go('files','Archivos',a.id)}${go('history','Historial',a.id)}${go('map','Destinos',a.id)}</div>
 <p>${esc(a.status)}</p></section>${flowTable()}
 <section>${title('Paquetes recientes','<small>Vista hexadecimal de los primeros 96 bytes</small>')}${table(['Hora','IP','Tamaño','Datos'],(data.packets||[]).map(x=>`<tr><td>${date(x.ts)}</td><td>${esc(x.ip)}</td><td>${bytes(x.bytes)}</td><td class="mono">${esc(x.preview)}</td></tr>`))}</section>`
}
function mapView(){
 return `<section>${title('País estimado de las conexiones',state.filter?go('map','Quitar filtro',state.app):'')}
 ${world(true)}<small>La IP puede corresponder a un intermediario. El tamaño indica el volumen total. IP Geolocation by DB-IP · Natural Earth.</small>
 ${table(['País','#Recibido','#Enviado','#Total'],data.countries.map(c=>`<tr><td>${c.country?`<button class="link" data-country="${esc(c.country)}">${esc(country(c.country))}</button>`:'Sin determinar'}</td><td class="num">${bytes(c.rx)}</td><td class="num">${bytes(c.tx)}</td><td class="num">${bytes(total(c))}</td></tr>`))}</section>${flowTable()}`
}
function history(){
 const all=data.months,peak=[...all].sort((a,b)=>total(b)-total(a))[0];
 const label=m=>new Date(m+'-15T12:00:00').toLocaleDateString('es-ES',{month:'long',year:'numeric'});
 return `<section>${title('Consumo mensual','<small>Todo el historial de Internet</small>')}${peak?`<div class="rule"><small>Máximo · ${label(peak.month)}</small><div class="big">${bytes(total(peak))}</div></div>
 ${all.map(m=>`<div class="rule">${row(`<b>${label(m.month)}</b>`,amounts(m)+`<b>${bytes(total(m))}</b>`)}${split(m.rx,m.tx,total(peak))}</div>`).join('')}`:empty('Los primeros datos aparecerán al detectar tráfico.')}</section>`
}
function alerts(){
 return `<section>${title('Aplicaciones aisladas')}${appTable(data.apps.filter(a=>a.blocked))}</section>
 <section>${title('Alertas recientes','<small>Últimos 100 incidentes</small>')}${data.alerts.map(r=>`<div class="rule">
 ${row(go('apps',r.name,r.app),`<small>${date(r.ts)}</small>`)}<h3>${esc(r.ip)} · ${r.port} / ${esc(r.proto)} · ${esc(r.route)}</h3>
 <p>${esc(r.source)} · PID ${r.pid} · ${esc(r.service||'Servicio sin determinar')}</p><div class="mono">${esc(r.path)}</div>
 <p class="warn">${esc(r.action)} · ${bytes(r.bytes)} en el evento detectado</p>
 <div class="inline">${go('files','Consultar archivos',r.app)}
 ${r.blocked?`<button data-action="restore" data-id="${r.app}">Restaurar Internet</button><button data-action="allow" data-id="${r.app}" data-alert="${r.id}">Permitir esta IP durante 15 min</button>`:r.until>data.now?`<b>Excepción hasta ${date(r.until)}</b>`:'<span>Sin bloqueo activo de la aplicación</span>'}</div></div>`).join('')||empty('No hay alertas registradas.')}</section>`
}
function files(){
 return `<section>${title('Actividad de archivos')}<p>Un acceso seguido de una conexión es un indicio. Por sí solo no confirma una subida.</p><form class="inline" id="pathForm"><input aria-label="Ruta de archivo" style="flex:1" placeholder="Buscar por ruta" value="${esc(state.path)}" id="path"><button>Buscar</button></form>
 ${table(['Fecha','Aplicación','Acción','Ruta'],data.files.map(f=>`<tr><td>${date(f.ts)}</td><td>${go('apps',f.name,f.app)}<br>PID ${f.pid}</td><td>${['Apertura','Lectura','Escritura','Cierre'][f.op]}</td><td class="mono">${esc(f.path)}</td></tr>`))}${pages(data.files)}</section>`
}
function preferences(){
 const check=(id,text)=>`<label><input type="checkbox" name="${id}" ${settings[id]!=='0'?'checked':''}>${text}</label>`;
 return `<form id="prefs"><div class="grid"><section><h2>Registro local</h2>
 <label><span>Años de historial</span><input name="years" type="number" min="1" max="100" required value="${Number(settings.years||2)}"></label>
 <p>${bytes(data.disk)} ocupados. Se conservan todos los registros y capturas del período. Las capturas están desactivadas inicialmente.</p>
 ${check('files','Vigilar archivos de todo el sistema')}${check('notify','Notificaciones del escritorio')}
 <h2 class="rule">Rutas de VPN</h2><p>Si la detección automática no identifica tu VPN, añade nombres separados por comas.</p>
 <label><span>Interfaces VPN</span><input name="vpn" placeholder="tun0, wg0" value="${esc(settings.vpn)}"></label>
 <label><span>Ejecutables del túnel exterior</span><input name="tunnels" placeholder="openvpn.exe" value="${esc(settings.tunnels)}"></label></section>
 <section><h2>Protección</h2>${check('protect','Aislar apps que contacten IP de riesgo')}
 <p>El bloqueo puede afectar a servicios legítimos y a la red local. No se garantiza detener el primer paquete.</p>
 ${check('online','Actualizar Spamhaus DROP y DB-IP')}
 <p>Las consultas de países y riesgos se realizan localmente. El servicio descarga las bases sin enviar las IP registradas.</p>
 <label><span>IP y rangos adicionales de riesgo</span><textarea rows="3" name="custom" placeholder="Una dirección o red CIDR por línea">${esc(settings.custom)}</textarea></label>
 <p>${Number(settings.riskCount||0)} reglas · DROP © The Spamhaus Project</p><small>Lista · ${date(settings.drop)}<br>Países · ${date(settings.geo)}</small>
 </section></div><div class="end space"><button type="submit" class="primary">Guardar ajustes</button></div></form>
 <section>${title('Estado del servicio',`<small>Desde ${date(settings.started)}</small>`)}<p>${esc(settings.sensor)} · ${esc(settings.fileSensor)}</p>
 ${data.issues.map(v=>`<div class="rule"><small>${date(v.ts)}</small><p>${esc(v.note)}</p></div>`).join('')}</section>`
}

function toast(msg){
 const box=$('#toast');box.textContent=msg;box.hidden=false;clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,5500)
}
function confirmAction(label,body){
 const q=$('#question');q.querySelector('h2').textContent=label;q.querySelector('p').textContent=body;
 return new Promise(resolve=>{q.onclose=()=>resolve(q.returnValue==='yes');$('#cancel').onclick=()=>q.close('no');$('#confirm').onclick=()=>q.close('yes');q.returnValue='no';q.showModal()})
}
async function call(request){
 if(!native)throw Error('Abre la aplicación de escritorio para conectar con el servicio.');
 return native.invoke('query',{request})
}
async function update(request){
 try{await call(request);toast('Cambio guardado');await refresh()}catch(e){toast(String(e));await refresh()}
}
async function refresh(){
 let seq=++revision;
 const {view,app}=state;
 $('#title').textContent=views[view][0];$('#period').hidden=['settings','alerts','history'].includes(view);
 for(const el of document.querySelectorAll('#nav button'))el.setAttribute('aria-current',view===el.dataset.view?'page':'false');
 try{
 const response=await call({cmd:'report',...state});
 if(seq!==revision)return;
 data=response;settings=Object.fromEntries(data.settings.map(v=>[v.key,v.value]));
 $('#context').textContent=data.apps.find(a=>a.id===app)?.name||'ESTE EQUIPO';
 $('#health').textContent=settings.sensor||'Servicio conectado';
 const incomplete=!settings.sensor||settings.sensor==='Iniciando';
 $('#banner').innerHTML=incomplete||data.issues[0]?.ts>data.now-300?`<div class="note between"><span>${esc(data.issues[0]?.note||'Iniciando la monitorización…')}</span>${go('settings','Detalles')}</div>`:'';
 const positions=Array.from(main.querySelectorAll('.scroll'),n=>n.scrollTop);
 main.innerHTML=({home,apps,map:mapView,history,alerts,files,settings:preferences})[view]();
 main.querySelectorAll('.scroll').forEach((node,i)=>node.scrollTop=positions[i]||0);
 }catch(err){
 if(seq!==revision)return;
 $('#health').textContent='Sin conexión';$('#banner').innerHTML='';
 main.innerHTML=`<section><h2>Monitor no disponible</h2><p>${esc(err)}</p><p>En Windows comprueba la tarea PulsoAgent. En Linux revisa pulso.service y el acceso del usuario al grupo pulso.</p><button data-retry="1">Volver a conectar</button></section>`;
 }
}
$('#nav').innerHTML=Object.entries(views).map(([key,[text,path]])=>`<button data-view="${key}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${text}</button>`).join('');
function theme(v){document.documentElement.style.colorScheme=v;localStorage.setItem('theme',v);$('#theme').textContent=v==='dark'?'☀  Tema claro':'☾  Tema oscuro'}
theme(localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
$('#theme').onclick=()=>theme(localStorage.getItem('theme')==='dark'?'light':'dark');
$('#period').onchange=e=>{state.period=e.target.value;state.offset=0;refresh()};
$('#reload').onclick=refresh;
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-view],[data-app],[data-country],[data-step],[data-retry],[data-action]');
 if(!el)return;
 const a=el.dataset;
 if(a.action){
 const msg={block:'Se interrumpirá el acceso a Internet de esta aplicación. También puede afectar a la red local.',restore:'La aplicación volverá a conectarse. Un nuevo intento hacia una IP de riesgo puede aislarla de nuevo.',allow:'Se restaurará Internet y se permitirá esta IP para la aplicación durante 15 minutos. Podría ser peligrosa.'};
 if(await confirmAction(data.apps.find(x=>x.id===+a.id)?.name||'Revisar acceso',msg[a.action]))await update({cmd:a.action,app:+a.id,alert:+a.alert||0});
 return;
 }
 if(a.country){state.filter=a.country;state.offset=0}
 else if(a.step){state.offset=Math.max(0,state.offset+Number(a.step))}
 else if(!a.retry){Object.assign(state,{view:a.view||'apps',app:Number(a.id||a.app||0),filter:'',offset:0,path:''});search='';window.scrollTo(0,0)}
 await refresh()
});
main.addEventListener('input',e=>{
 if(e.target.id==='search'){search=e.target.value;$('#appList').innerHTML=appTable(data.apps.filter(a=>a.path.toLowerCase().includes(search.toLowerCase())))}
});
main.addEventListener('change',async e=>{
 if(e.target.id!=='capture')return;
 const mode=Number(e.target.value);
 if(mode===0||await confirmAction('Activar captura','Se guardarán paquetes locales que pueden contener información privada. El uso de disco puede crecer rápidamente.'))await update({cmd:'capture',app:state.app,mode});
 else refresh()
});
main.addEventListener('submit',async e=>{
 e.preventDefault();
 if(e.target.id==='pathForm'){state.path=$('#path').value;state.offset=0;refresh();return}
 const f=new FormData(e.target);
 if(Number(f.get('years'))<Number(settings.years||2)&&!await confirmAction('Reducir historial','En la próxima limpieza se eliminarán los registros y capturas que superen el nuevo período.'))return;
 const req={cmd:'settings',...Object.fromEntries(f),years:Number(f.get('years'))};
 for(let k of ['files','protect','notify','online'])req[k]=f.has(k);
 await update(req)
});
refresh();
setInterval(()=>{if(!document.hidden&&!$('#question').open&&['home','apps','alerts'].includes(state.view)&&!state.offset&&!main.contains(document.activeElement)&&!window.getSelection().toString())refresh()},3000);

