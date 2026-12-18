'use strict';
const $ = s => document.querySelector(s), main = $('#content'), tip = $('#tip');
const views = {
  home: ['Resumen', '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'],
  apps: ['Aplicaciones', '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'],
  map: ['Destinos', '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18Z"/>'],
  history: ['Historial', '<path d="M3 20h18"/><rect x="5" y="10" width="3" height="7" rx="1"/><rect x="10.5" y="5" width="3" height="12" rx="1"/><rect x="16" y="8" width="3" height="9" rx="1"/>'],
  alerts: ['Cuarentena', '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/>'],
  files: ['Archivos', '<path d="M3 7a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.6.8l1 1.2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>'],
  settings: ['Ajustes', '<path d="M4 6h4m4 0h8M4 12h10m4 0h2M4 18h6m4 0h6"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="12" cy="18" r="2"/>']
};
const icons = {
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  download: '<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M6 6v13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6"/>',
  shieldCheck: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  shieldAlert: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="M12 8v4m0 3.5v.5"/>',
  shieldBan: '<path d="M12 3 4 6.5v5.5c0 4.8 3.4 8.7 8 10 4.6-1.3 8-5.2 8-10V6.5L12 3Z"/><path d="m8.5 8.5 7 7"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18Z"/>',
  server: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><circle cx="7" cy="7" r=".6"/><circle cx="7" cy="17" r=".6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const icon = (name, cls = '') => icons[name] ? `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>` : '';
const avatarClass = name => {
  let h = 0;
  for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 6 ? `av${h % 6}` : '';
};
const viewKeys = Object.keys(views);
const modes = ['Desactivada', 'Inteligente', 'Permanente'];
const routeMeta = {
  VPN: ['vpn', 'var(--vpn)', 'lock'],
  Directo: ['direct', 'var(--blue)', 'globe'],
  'Sin determinar': ['local', 'var(--mut)', ''],
  Local: ['local', 'var(--line)', 'server'],
  'Túnel': ['tunnel', 'var(--tunnel)', 'shieldCheck']
};
const opNames = ['Apertura', 'Lectura', 'Escritura', 'Cierre'];
const opClasses = ['direct', 'ok', 'warn', 'local'];

const state = { view: 'home', app: 0, period: 'today', filter: '', route: '', q: '', op: -1, offset: 0, path: '' };
let data, settings = {}, revision = 0, search = '', appFilter = 'all', appSort = 'total', timer, tipLock = false;
const native = window.__TAURI__?.core;

function esc(v) {
  return String(v ?? '').replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;' }[c]));
}
function bytes(v = 0) {
  let n = Number(v), i = 0;
  while (n >= 1000 && i < 5) { n /= 1000; i++; }
  return n.toLocaleString('es-ES', { maximumFractionDigits: i ? 2 : 0 }) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB', 'PB'][i];
}
const date = t => t ? new Date(Number(t) * 1000).toLocaleString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Sin actualizar';
const shortTime = t => new Date(Number(t) * 1000).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const country = c => { try { return c ? new Intl.DisplayNames(['es'], { type: 'region' }).of(c) : 'Sin determinar'; } catch { return 'Sin determinar'; } };
const total = r => (r.rx || 0) + (r.tx || 0);
const sum = (arr, k) => arr.reduce((s, v) => s + (v[k] || 0), 0);
const empty = t => `<div class="empty">${esc(t)}</div>`;
const row = (a, b) => `<div class="between">${a}${b}</div>`;
const title = (t, extra = '') => row(`<h2>${t}</h2>`, extra);
const go = (target, label, app = 0) => `<button type="button" class="link" data-view="${target}" data-id="${app}">${esc(label)}</button>`;
const split = (rx, tx, m = rx + tx) => `<div class="bar"><i style="width:${100 * rx / (m || 1)}%"></i><i style="width:${100 * tx / (m || 1)}%"></i></div>`;
const amounts = r => `<div class="inline"><strong class="blue">↓ ${bytes(r.rx)}</strong><strong class="green">↑ ${bytes(r.tx)}</strong></div>`;
const pill = (text, cls = '', ico = '') => `<span class="pill ${cls}">${ico ? icon(ico, 'sm') : ''}${esc(text)}</span>`;
const routePills = r => (r || '').split(',').map(x => x.trim()).filter(Boolean).map(x => pill(x, routeMeta[x]?.[0] || '', routeMeta[x]?.[2] || '')).join(' ') || '<span class="muted">—</span>';

function table(head, rows) {
  return rows.length
    ? `<div class="scroll"><table><thead><tr>${head.map(x => `<th class="${x.startsWith('#') ? 'num' : ''}">${x.replace(/^#/, '')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    : empty('Sin registros en este período');
}

function pages(list) {
  return state.offset || list.length === 80
    ? `<div class="space between"><button type="button" data-step="-80" ${!state.offset ? 'disabled' : ''}>Anterior</button><small>Registros ${state.offset + 1}–${state.offset + list.length}</small><button type="button" data-step="80" ${list.length < 80 ? 'disabled' : ''}>Siguiente</button></div>`
    : '';
}

function showTip(x, y, html) {
  tipLock = true;
  tip.innerHTML = html;
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.min(window.innerWidth - r.width - 12, Math.max(12, x + 14)) + 'px';
  tip.style.top = Math.min(window.innerHeight - r.height - 12, Math.max(12, y - r.height - 10)) + 'px';
}
function hideTip() { tipLock = false; tip.hidden = true; }

function exportCsv(filename, headers, rows) {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [headers.map(cell).join(','), ...rows.map(r => r.map(cell).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast(`Exportado ${filename}`);
}

function hexAscii(hex) {
  if (!hex) return '';
  const clean = String(hex).replace(/[^0-9a-fA-F]/g, '');
  const lines = [];
  for (let i = 0; i < clean.length; i += 32) {
    const slice = clean.slice(i, i + 32);
    const bytesArr = slice.match(/.{1,2}/g) || [];
    const hexPart = bytesArr.join(' ').padEnd(47, ' ');
    const ascii = bytesArr.map(b => {
      const code = parseInt(b, 16);
      return code >= 32 && code <= 126 ? String.fromCharCode(code) : '.';
    }).join('');
    lines.push(`${i.toString(16).padStart(4, '0')}  ${hexPart}  ${ascii}`);
  }
  return `<pre class="hexDump">${esc(lines.join('\n'))}</pre>`;
}

function speed() {
  const d = data.samples || [], byTime = Object.fromEntries(d.map(s => [s.ts, s]));
  const max = Math.max(1, ...d.flatMap(x => [x.rx || 0, x.tx || 0]));
  const pts = Array.from({ length: 60 }, (_, i) => {
    const ts = data.now - 59 + i;
    const s = byTime[ts] || { rx: 0, tx: 0 };
    return { i, ts, rx: s.rx || 0, tx: s.tx || 0 };
  });
  const path = k => pts.map((p, i) => `${i ? 'L' : 'M'}${i},${(96 - 88 * p[k] / max).toFixed(2)}`).join(' ');
  return `<div class="chartWrap" data-chart="speed">
    <svg viewBox="0 0 59 100" preserveAspectRatio="none" class="chart" role="img" aria-label="Descarga y subida de los últimos 60 segundos">
      <defs><linearGradient id="fillRx" x2="0" y2="1"><stop stop-color="var(--blue)" stop-opacity=".28"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>
      <path d="M0 8H59M0 38H59M0 68H59M0 96H59" stroke="var(--line)" stroke-dasharray="3 4"/>
      <path d="${path('rx')}L59 100H0Z" fill="url(#fillRx)"/>
      <path d="${path('rx')}" stroke="var(--blue)" stroke-width="2" fill="none"/>
      <path d="${path('tx')}" stroke="var(--green)" stroke-width="2" fill="none"/>
      <line class="crosshair" x1="0" y1="0" x2="0" y2="100" stroke="var(--mut)" stroke-width=".6" stroke-dasharray="2 2" visibility="hidden"/>
    </svg>
    ${row('<small>Hace 60 s</small>', `<small>Pico · ${bytes(max === 1 ? 0 : max)}/s</small>`)}
  </div>`;
}

function world(big = false) {
  const list = data.countries || [], top = list.filter(r => atlas.points[r.country] && total(r) > 0);
  const max = Math.max(1, ...top.map(total));
  return `<svg class="map ${big ? 'large' : ''}" viewBox="0 0 720 308" role="img" aria-label="Países de las IP contactadas">
    <path fill="var(--blue)" opacity=".2" fill-rule="evenodd" stroke="var(--card)" stroke-width=".7" d="${atlas.path}"/>
    ${top.map(x => {
      const [a, b] = atlas.points[x.country], r = 4 + Math.sqrt(total(x) / max) * 9;
      const active = state.filter === x.country;
      return `<g class="countryNode" data-country="${esc(x.country)}" data-tip="${esc(country(x.country))} · ↓ ${bytes(x.rx)} · ↑ ${bytes(x.tx)}">
        <circle cx="${a}" cy="${b}" r="${r * 1.9}" fill="var(--blue)" opacity="${active ? '.34' : '.17'}"/>
        <circle class="bubble" cx="${a}" cy="${b}" r="${r}" fill="${active ? 'var(--green)' : 'var(--blue)'}" stroke="var(--edge)" stroke-width="${active ? '2.5' : '1.8'}"/>
      </g>`;
    }).join('')}
  </svg>`;
}

function appTable(list) {
  const maxApp = Math.max(1, ...list.map(total));
  return table(['Aplicación', 'Ruta', '#Recibido', '#Enviado', '#Total', 'Captura'], list.map(a => `
    <tr data-app="${a.id}">
      <td>
        <div class="appName">
          <span class="initial ${avatarClass(a.name)}">${esc(a.name[0]?.toUpperCase() || '?')}</span>
          <div style="min-width:0">
            <div>${go('apps', a.name, a.id)}</div>
            <div class="miniBar"><i style="width:${Math.max(3, 100 * total(a) / maxApp)}%"></i></div>
          </div>
        </div>
        ${a.blocked ? pill('Bloqueada', 'warn') : ''}
      </td>
      <td>${routePills(a.routes)}</td>
      <td class="num blue">${bytes(a.rx)}</td>
      <td class="num green">${bytes(a.tx)}</td>
      <td class="num"><b>${bytes(total(a))}</b></td>
      <td>${pill(modes[a.mode] || 'Desactivada', a.mode === 2 ? 'warn' : a.mode === 1 ? 'direct' : 'local')}</td>
    </tr>`));
}

function flowTable(extra = '') {
  const list = data.flows || [];
  const routes = ['Todas', 'VPN', 'Directo', 'Local', 'Túnel'];
  const controls = `<div class="between space" style="gap:8px">
    <div class="chips">${routes.map(r => {
      const val = r === 'Todas' ? '' : r;
      return `<button type="button" class="chip" data-route="${esc(val)}" aria-pressed="${state.route === val}">${esc(r)}</button>`;
    }).join('')}</div>
    <div class="inline">
      <div class="searchWrap"><input id="flowSearch" style="width:215px" placeholder="Filtrar IP, puerto o proto" aria-label="Filtrar conexiones" value="${esc(state.q)}">${icon('search')}</div>
      ${list.length ? `<button type="button" id="csvFlows">${icon('download')}Exportar CSV</button>` : ''}
    </div>
  </div>`;
  return `<section>${title('Conexiones', extra || '<small>Muestras agregadas por segundo</small>')}${controls}${table(['Fecha', 'Proceso', 'Destino', 'Protocolo', 'Ruta', '#↓ / ↑'], list.map(r => `
    <tr>
      <td>${date(r.ts)}</td>
      <td>${go('apps', r.name, r.app)}<br><small>PID ${r.pid} ${esc(r.service)}</small></td>
      <td class="mono">${esc(r.ip)} : ${r.port}<br><small>${esc(country(r.country))}</small></td>
      <td>${pill(r.proto, 'local')}<br><small>Local · ${esc(r.local)} : ${r.src}</small></td>
      <td>${routePills(r.route)}</td>
      <td class="num"><span class="blue">${bytes(r.rx)}</span><br><span class="green">${bytes(r.tx)}</span></td>
    </tr>`))}${pages(list)}</section>`;
}

function home() {
  const internet = data.routes.filter(x => ['VPN', 'Directo', 'Sin determinar'].includes(x.route));
  const rx = sum(internet, 'rx'), tx = sum(internet, 'tx'), netTotal = rx + tx;
  const vpnBytes = total(data.routes.find(x => x.route === 'VPN') || {});
  const vpnPct = netTotal ? Math.round(100 * vpnBytes / netTotal) : 0;
  const samples = data.samples || [];
  const latest = samples.find(s => s.ts === data.now) || samples[samples.length - 1] || { rx: 0, tx: 0 };
  const peak = Math.max(0, ...samples.map(s => Math.max(s.rx || 0, s.tx || 0)));
  const list = data.countries.filter(c => c.country);
  const maxC = Math.max(1, ...list.map(total));
  const blocked = data.apps.filter(a => a.blocked);
  const allRoutes = ['VPN', 'Directo', 'Sin determinar', 'Local', 'Túnel'];
  const allRouteSum = Math.max(1, sum(data.routes, 'rx') + sum(data.routes, 'tx'));

  return `<div class="kpiGrid">
    <div class="kpi"><div class="kpiHead"><small>Consumo de Internet</small><span class="kpiIcon">${icon('activity')}</span></div><div class="kpiValue">${bytes(netTotal)}</div>${amounts({ rx, tx })}</div>
    <div class="kpi"><div class="kpiHead"><small>Velocidad actual</small><span class="kpiIcon green">${icon('zap')}</span></div><div class="kpiValue">${bytes((latest.rx || 0) + (latest.tx || 0))}/s</div><small>Pico 60 s · ${bytes(peak)}/s</small></div>
    <div class="kpi"><div class="kpiHead"><small>Aplicaciones activas</small><span class="kpiIcon vpn">${icon('layers')}</span></div><div class="kpiValue">${data.apps.length}</div><small>${vpnPct}% por VPN</small></div>
    <div class="kpi"><div class="kpiHead"><small>Protección</small><span class="kpiIcon ${blocked.length ? 'warn' : 'green'}">${icon(blocked.length ? 'shieldAlert' : 'shieldCheck')}</span></div><div class="kpiValue ${blocked.length ? 'warn' : 'green'}">${blocked.length ? `${blocked.length} bloqueada${blocked.length === 1 ? '' : 's'}` : 'Sin bloqueos'}</div><small>${Number(settings.riskCount || 0).toLocaleString('es-ES')} reglas activas</small></div>
  </div>
  <div class="grid">
    <section>${title('Tráfico en vivo', '<div class="inline"><span class="pill direct">↓ Descarga</span><span class="pill ok">↑ Subida</span><span class="tag">60 s</span></div>')}
      ${speed()}</section>
    <section>${title('Destinos globales', go('map', 'Ver mapa →'))}${world()}
      ${list.length ? list.slice(0, 4).map(c => `<div class="between" style="margin-top:8px"><div><b>${esc(country(c.country))}</b><div class="miniBar"><i style="width:${Math.max(4, 100 * total(c) / maxC)}%"></i></div></div>${amounts(c)}</div>`).join('') : '<p>Aún no hay destinos geolocalizados.</p>'}
      <small class="space" style="display:block">IP Geolocation by DB-IP · Natural Earth</small></section>
  </div>
  ${blocked.length ? `<div class="note between"><b>${blocked.length} ${blocked.length === 1 ? 'aplicación con bloqueo solicitado' : 'aplicaciones con bloqueo solicitado'}</b>${go('alerts', 'Revisar en Cuarentena →')}</div>` : ''}
  <section>${title('Rutas de red', '<small>El túnel exterior y la red local se muestran aparte</small>')}
    <div class="stackBar">${allRoutes.map(k => {
      const v = total(data.routes.find(x => x.route === k) || {});
      const w = 100 * v / allRouteSum;
      return w > 0 ? `<span style="width:${w.toFixed(2)}%;background:${routeMeta[k][1]}" title="${esc(k)}: ${bytes(v)}"></span>` : '';
    }).join('')}</div>
    <div class="inline space">${allRoutes.map(k => {
      const a = data.routes.find(x => x.route === k);
      const v = a ? total(a) : 0;
      const pct = Math.round(100 * v / allRouteSum);
      return `<div style="flex:1;min-width:100px"><small class="inline" style="gap:6px"><span class="dot" style="background:${routeMeta[k][1]}"></span>${k}</small><h2>${bytes(v)}</h2><small>${pct}%</small></div>`;
    }).join('')}</div></section>
  <section>${title('Principales aplicaciones', go('apps', 'Ver todas →'))}${appTable(data.apps.slice(0, 6))}</section>
  <section>${title('Adaptadores de red', '<small>Contadores del sistema, incluidos los túneles</small>')}${table(['Interfaz', 'Tipo', '#Recibido', '#Enviado'], data.interfaces.map(a => `<tr><td><b>${esc(a.name)}</b></td><td>${routePills(a.route)}</td><td class="num blue">${bytes(a.rx)}</td><td class="num green">${bytes(a.tx)}</td></tr>`))}</section>`;
}

function filteredApps() {
  const q = search.toLowerCase();
  const list = data.apps.filter(r => {
    if (q && !r.path.toLowerCase().includes(q) && !r.name.toLowerCase().includes(q)) return false;
    if (appFilter === 'vpn') return (r.routes || '').includes('VPN');
    if (appFilter === 'direct') return (r.routes || '').includes('Directo');
    if (appFilter === 'blocked') return !!r.blocked;
    if (appFilter === 'capture') return r.mode > 0;
    return true;
  });
  const cmp = {
    total: (a, b) => total(b) - total(a),
    rx: (a, b) => b.rx - a.rx,
    tx: (a, b) => b.tx - a.tx,
    name: (a, b) => a.name.localeCompare(b.name, 'es'),
    blocked: (a, b) => (b.blocked - a.blocked) || (total(b) - total(a))
  }[appSort];
  return [...list].sort(cmp);
}

function apps() {
  const a = data.apps.find(x => x.id === state.app);
  if (!a) {
    const list = filteredApps();
    const chips = [['all', 'Todas'], ['vpn', 'VPN'], ['direct', 'Directo'], ['blocked', 'Bloqueadas'], ['capture', 'Captura']];
    return `<section>${title('Consumo por aplicación', `<div class="inline">
      <div class="searchWrap"><input style="width:220px" id="search" placeholder="Buscar aplicación o ruta" aria-label="Buscar aplicación" value="${esc(search)}">${icon('search')}</div>
      <select id="appSort" aria-label="Ordenar aplicaciones">
        <option value="total" ${appSort === 'total' ? 'selected' : ''}>Mayor total</option>
        <option value="rx" ${appSort === 'rx' ? 'selected' : ''}>Mayor descarga</option>
        <option value="tx" ${appSort === 'tx' ? 'selected' : ''}>Mayor subida</option>
        <option value="name" ${appSort === 'name' ? 'selected' : ''}>Nombre A–Z</option>
        <option value="blocked" ${appSort === 'blocked' ? 'selected' : ''}>Bloqueadas primero</option>
      </select>
      ${list.length ? `<button type="button" id="csvApps">${icon('download')}Exportar CSV</button>` : ''}
    </div>`)}
    <div class="chips space">${chips.map(([k, lbl]) => `<button type="button" class="chip" data-appfilter="${k}" aria-pressed="${appFilter === k}">${lbl}</button>`).join('')}</div>
    <div id="appList">${appTable(list)}</div></section>${flowTable()}`;
  }
  const topCountries = (data.countries || []).filter(c => c.country).slice(0, 5);
  return `<section>
    ${row(go('apps', '← Aplicaciones'), `<div class="inline">${routePills(a.routes)}${a.blocked ? pill('Bloqueo activo', 'warn') : pill('Permitida', 'ok')}</div>`)}
    <div class="inline space" style="gap:14px">
      <span class="initial lg ${avatarClass(a.name)}">${esc(a.name[0]?.toUpperCase() || '?')}</span>
      <div style="min-width:0;flex:1">
        <h2>${esc(a.name)}</h2>
        <div class="inline" style="margin-top:4px"><span class="mono muted">${esc(a.path)}</span><button type="button" class="link" id="copyPath" data-copy="${esc(a.path)}">${icon('copy', 'sm')}Copiar ruta</button></div>
      </div>
    </div>
    <div class="kpiGrid space" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      <div class="kpi"><small>Total</small><div class="kpiValue">${bytes(total(a))}</div></div>
      <div class="kpi"><small>Recibido</small><div class="kpiValue blue">↓ ${bytes(a.rx)}</div></div>
      <div class="kpi"><small>Enviado</small><div class="kpiValue green">↑ ${bytes(a.tx)}</div></div>
    </div>
    <div class="rule between">
      <div><b>Captura de paquetes</b><p>${['Se conservan las estadísticas y las conexiones.', 'Tras una alerta se capturan hasta cinco minutos de actividad observable.', 'Se guardan los paquetes atribuibles a este programa. El uso de disco puede ser elevado.'][a.mode]}</p></div>
      <select id="capture" aria-label="Captura de paquetes">${modes.map((m, i) => `<option value="${i}" ${i === a.mode ? 'selected' : ''}>${m}</option>`).join('')}</select>
    </div>
    <small>${esc(settings.pcap || 'Linux · hasta 2048 bytes por paquete. Windows · requiere Npcap.')}</small>
    <div class="rule between">
      <button type="button" class="${a.blocked ? 'primary' : 'danger'}" data-action="${a.blocked ? 'restore' : 'block'}" data-id="${a.id}">${icon(a.blocked ? 'shieldCheck' : 'shieldBan')}${a.blocked ? 'Restaurar Internet' : 'Bloquear Internet'}</button>
      <div class="inline">${go('files', 'Archivos', a.id)}${go('history', 'Historial', a.id)}${go('map', 'Destinos', a.id)}</div>
    </div>
    ${a.status ? `<p class="space">${esc(a.status)}</p>` : ''}
  </section>
  <div class="grid">
    <section>${title('Tráfico en vivo (60 s)')}${speed()}</section>
    <section>${title('Destinos de esta aplicación', go('map', 'Ver mapa →', a.id))}${topCountries.length ? topCountries.map(c => row(`<b>${esc(country(c.country))}</b>`, amounts(c))).join('') : empty('Sin destinos externos en este período')}</section>
  </div>
  ${flowTable()}
  <section>${title('Paquetes recientes', '<small>Vista hexadecimal + ASCII de los primeros 96 bytes</small>')}${table(['Hora', 'IP', 'Tamaño', 'Volcado'], (data.packets || []).map(x => `<tr><td>${date(x.ts)}</td><td class="mono">${esc(x.ip)}</td><td>${bytes(x.bytes)}</td><td>${hexAscii(x.preview)}</td></tr>`))}</section>`;
}

function mapView() {
  const maxC = Math.max(1, ...(data.countries || []).map(total));
  return `<section>${title('País estimado de las conexiones', state.filter ? `<button type="button" class="chip" data-country="" aria-pressed="true">Filtro: ${esc(country(state.filter))} ✕</button>` : '')}
    ${world(true)}<small>La IP puede corresponder a un intermediario. Haz clic en un país para filtrar. IP Geolocation by DB-IP · Natural Earth.</small>
    ${table(['País', '#Recibido', '#Enviado', '#Total'], (data.countries || []).map(c => `<tr>
      <td>${c.country ? `<button type="button" class="link" data-country="${esc(c.country)}">${esc(country(c.country))}</button>` : 'Sin determinar'}<div class="miniBar"><i style="width:${Math.max(3, 100 * total(c) / maxC)}%"></i></div></td>
      <td class="num blue">${bytes(c.rx)}</td><td class="num green">${bytes(c.tx)}</td><td class="num"><b>${bytes(total(c))}</b></td>
    </tr>`))}</section>${flowTable()}`;
}

function history() {
  const all = data.months || [], peak = [...all].sort((a, b) => total(b) - total(a))[0];
  const grandTotal = all.reduce((s, m) => s + total(m), 0);
  const avg = all.length ? grandTotal / all.length : 0;
  const label = m => new Date(m + '-15T12:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  const shortLabel = m => new Date(m + '-15T12:00:00').toLocaleDateString('es-ES', { month: 'short' });
  const chartMonths = [...all].slice(0, 12).reverse();
  const maxBar = Math.max(1, ...chartMonths.map(total));

  const barSvg = chartMonths.length ? `<svg viewBox="0 0 ${chartMonths.length * 44} 130" class="barChart" role="img" aria-label="Consumo mensual">
    ${chartMonths.map((m, idx) => {
      const x = idx * 44 + 8, rxH = 92 * m.rx / maxBar, txH = 92 * m.tx / maxBar;
      const tipText = `${label(m.month)} · ↓ ${bytes(m.rx)} · ↑ ${bytes(m.tx)}`;
      return `<g data-tip="${esc(tipText)}">
        <rect x="${x}" y="${102 - rxH}" width="12" height="${Math.max(1, rxH)}" rx="3" fill="var(--blue)"/>
        <rect x="${x + 14}" y="${102 - txH}" width="12" height="${Math.max(1, txH)}" rx="3" fill="var(--green)"/>
        <text x="${x + 13}" y="120" text-anchor="middle" fill="var(--mut)" font-size="9">${esc(shortLabel(m.month))}</text>
      </g>`;
    }).join('')}
  </svg>` : '';

  return `${all.length ? `<div class="kpiGrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div class="kpi"><div class="kpiHead"><small>Total histórico</small><span class="kpiIcon">${icon('clock')}</span></div><div class="kpiValue">${bytes(grandTotal)}</div><small>${all.length} ${all.length === 1 ? 'mes' : 'meses'} registrados</small></div>
    <div class="kpi"><div class="kpiHead"><small>Mes pico · ${label(peak.month)}</small><span class="kpiIcon green">${icon('zap')}</span></div><div class="kpiValue blue">${bytes(total(peak))}</div>${amounts(peak)}</div>
    <div class="kpi"><div class="kpiHead"><small>Promedio mensual</small><span class="kpiIcon vpn">${icon('activity')}</span></div><div class="kpiValue">${bytes(avg)}</div><small>Solo tráfico de Internet</small></div>
  </div>` : ''}
  <section>${title('Consumo mensual', '<small>Todo el historial de Internet</small>')}
    ${peak ? `${barSvg}${all.map(m => `<div class="rule">${row(`<b>${label(m.month)}</b>`, amounts(m) + `<b>${bytes(total(m))}</b>`)}${split(m.rx, m.tx, total(peak))}</div>`).join('')}` : empty('Los primeros datos aparecerán al detectar tráfico.')}
  </section>`;
}

function alerts() {
  const blockedApps = data.apps.filter(a => a.blocked);
  const protectOn = settings.protect !== '0';
  return `<div class="kpiGrid" style="grid-template-columns:repeat(3,minmax(0,1fr))">
    <div class="kpi"><div class="kpiHead"><small>Estado de protección</small><span class="kpiIcon ${protectOn ? 'green' : 'warn'}">${icon(protectOn ? 'shieldCheck' : 'shieldAlert')}</span></div><div class="kpiValue ${protectOn ? 'green' : 'warn'}">${protectOn ? 'Activa' : 'Pausada'}</div><small>${Number(settings.riskCount || 0).toLocaleString('es-ES')} rangos vigilados</small></div>
    <div class="kpi"><div class="kpiHead"><small>Aplicaciones aisladas</small><span class="kpiIcon ${blockedApps.length ? 'warn' : ''}">${icon('shieldBan')}</span></div><div class="kpiValue ${blockedApps.length ? 'warn' : ''}">${blockedApps.length}</div><small>Aislamiento por ejecutable</small></div>
    <div class="kpi"><div class="kpiHead"><small>Incidentes recientes</small><span class="kpiIcon">${icon('activity')}</span></div><div class="kpiValue">${data.alerts.length}</div><small>Últimos 100 eventos</small></div>
  </div>
  <section>${title('Aplicaciones aisladas')}${appTable(blockedApps)}</section>
  <section>${title('Alertas recientes', '<small>Últimos 100 incidentes</small>')}${data.alerts.map(r => {
    const rem = r.until > data.now ? Math.ceil((r.until - data.now) / 60) : 0;
    return `<div class="rule">
      ${row(go('apps', r.name, r.app), `<small>${date(r.ts)}</small>`)}
      <h3 class="space">${esc(r.ip)} · ${r.port} / ${esc(r.proto)} · ${routePills(r.route)}</h3>
      <p>${esc(r.source)} · PID ${r.pid} · ${esc(r.service || 'Servicio sin determinar')}</p>
      <div class="mono muted">${esc(r.path)}</div>
      <p class="warn">${esc(r.action)} · ${bytes(r.bytes)} en el evento detectado</p>
      <div class="inline">${go('files', 'Consultar archivos', r.app)}
        ${r.blocked ? `<button type="button" class="primary" data-action="restore" data-id="${r.app}">Restaurar Internet</button><button type="button" data-action="allow" data-id="${r.app}" data-alert="${r.id}">Permitir esta IP 15 min</button>` : rem > 0 ? pill(`Excepción activa · ${rem} min`, 'ok') : pill('Sin bloqueo activo', 'local')}
      </div>
    </div>`;
  }).join('') || empty('No hay alertas registradas.')}</section>`;
}

function files() {
  const ops = [[-1, 'Todas'], [0, 'Apertura'], [1, 'Lectura'], [2, 'Escritura'], [3, 'Cierre']];
  const list = data.files || [];
  return `<section>${title('Actividad de archivos', list.length ? `<button type="button" id="csvFiles">${icon('download')}Exportar CSV</button>` : '')}
    <p>Un acceso seguido de una conexión es un indicio. Por sí solo no confirma una subida.</p>
    <form class="inline" id="pathForm">
      <div class="searchWrap" style="flex:1;min-width:200px"><input aria-label="Ruta de archivo" placeholder="Buscar por ruta" value="${esc(state.path)}" id="path">${icon('search')}</div>
      <button type="submit">Buscar</button>
    </form>
    <div class="chips space">${ops.map(([k, lbl]) => `<button type="button" class="chip" data-op="${k}" aria-pressed="${state.op === k}">${lbl}</button>`).join('')}</div>
    ${table(['Fecha', 'Aplicación', 'Acción', 'Ruta'], list.map(f => `<tr><td>${date(f.ts)}</td><td>${go('apps', f.name, f.app)}<br><small>PID ${f.pid}</small></td><td>${pill(opNames[f.op] || 'Otro', opClasses[f.op] || 'local')}</td><td class="mono">${esc(f.path)}</td></tr>`))}${pages(list)}</section>`;
}

function mcpSnippet() {
  const isWin = /Windows/i.test(navigator.userAgent) || String(settings.sensor || '').includes('ETW');
  const cmd = isWin ? 'C:\\\\Program Files\\\\Pulso\\\\pulso-agent.exe' : '/usr/lib/pulso/pulso-agent';
  return JSON.stringify({ mcpServers: { pulso: { command: cmd, args: ['--mcp'] } } }, null, 2);
}

function preferences() {
  const check = (id, text) => `<label class="switch"><span>${text}</span><input type="checkbox" name="${id}" ${settings[id] !== '0' ? 'checked' : ''}></label>`;
  const mcpJson = mcpSnippet();
  return `<form id="prefs"><div class="grid">
    <section><h2>Registro local</h2>
      <label><span>Años de historial</span><input name="years" type="number" min="1" max="100" required value="${Number(settings.years || 2)}"></label>
      <div class="between space"><small>${bytes(data.disk)} ocupados en base local.</small><button type="button" id="pruneBtn">${icon('trash')}Limpiar vencidos</button></div>
      ${check('files', 'Vigilar archivos de todo el sistema')}
      ${check('notify', 'Notificaciones del escritorio')}
      <h2 class="rule">Rutas de VPN</h2>
      <p>Si la detección automática no identifica tu VPN, añade nombres separados por comas.</p>
      <label><span>Interfaces VPN</span><input name="vpn" placeholder="tun0, wg0" value="${esc(settings.vpn)}"></label>
      <label><span>Ejecutables del túnel exterior</span><input name="tunnels" placeholder="openvpn.exe" value="${esc(settings.tunnels)}"></label>
    </section>
    <section><h2>Protección</h2>
      ${check('protect', 'Aislar apps que contacten IP de riesgo')}
      <p>El bloqueo puede afectar a servicios legítimos y a la red local. No se garantiza detener el primer paquete.</p>
      ${check('online', 'Actualizar Spamhaus DROP y DB-IP')}
      <p>Las consultas de países y riesgos se realizan localmente sin enviar las IP registradas.</p>
      <label><span>IP y rangos adicionales de riesgo</span><textarea rows="3" name="custom" placeholder="Una dirección o red CIDR por línea">${esc(settings.custom)}</textarea></label>
      <div class="between space">
        <div><b>${Number(settings.riskCount || 0).toLocaleString('es-ES')} reglas</b><br><small>Lista · ${date(settings.drop)}<br>Países · ${date(settings.geo)}</small></div>
        <button type="button" id="refreshIntelBtn">${icon('refresh')}Actualizar listas ahora</button>
      </div>
    </section>
  </div><div class="end space"><button type="submit" class="primary">Guardar ajustes</button></div></form>
  <section>${title('Estado del servicio', `<small>Desde ${date(settings.started)}</small>`)}
    <div class="inline space">${pill(settings.sensor || 'Sin sensor de red', 'direct')}${pill(settings.fileSensor || 'Sin sensor de archivos', 'ok')}${settings.pcap ? pill(settings.pcap, 'local') : ''}</div>
    ${data.issues.map(v => `<div class="rule"><small>${date(v.ts)}</small><p>${esc(v.note)}</p></div>`).join('') || '<p class="space">Sin incidencias recientes.</p>'}
  </section>
  <section>${title('Servidor MCP (Asistentes de IA)', `<button type="button" id="copyMcp" data-copy="${esc(mcpJson)}">${icon('copy', 'sm')}Copiar configuración MCP</button>`)}
    <p>Conecta asistentes compatibles con Model Context Protocol (Antigravity, Claude Desktop, Cursor) por <code>stdio</code> local para analizar métricas y ejecutar bloqueos o capturas.</p>
    <pre class="hexDump space">${esc(mcpJson)}</pre>
  </section>`;
}

function toast(msg) {
  const box = $('#toast'); box.textContent = msg; box.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => box.hidden = true, 4800);
}

function confirmAction(label, body) {
  const q = $('#question');
  q.querySelector('h2').textContent = label;
  q.querySelector('p').textContent = body;
  return new Promise(resolve => {
    q.onclose = () => resolve(q.returnValue === 'yes');
    $('#cancel').onclick = () => q.close('no');
    $('#confirm').onclick = () => q.close('yes');
    q.returnValue = 'no';
    q.showModal();
  });
}

async function call(request) {
  if (!native) throw Error('Abre la aplicación de escritorio para conectar con el servicio.');
  return native.invoke('query', { request });
}

async function update(request, okMsg = 'Cambio guardado') {
  try { await call(request); toast(okMsg); await refresh(); }
  catch (e) { toast(String(e)); await refresh(); }
}

function renderNav(blockedCount = 0) {
  $('#nav').innerHTML = Object.entries(views).map(([key, [text, path]]) => {
    const badge = key === 'alerts' && blockedCount > 0 ? `<span class="badge">${blockedCount}</span>` : '';
    const d = key === 'alerts' && blockedCount > 0 ? icons.shieldAlert : path;
    return `<button type="button" data-view="${key}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg><span>${text}</span>${badge}</button>`;
  }).join('');
}

async function refresh() {
  const seq = ++revision;
  const { view, app } = state;
  $('#reload').classList.add('spin');
  $('#title').textContent = views[view][0];
  $('#period').hidden = ['settings', 'alerts', 'history'].includes(view);
  for (const el of document.querySelectorAll('#period button')) {
    el.setAttribute('aria-pressed', String(el.dataset.period === state.period));
  }
  for (const el of document.querySelectorAll('#nav button')) {
    el.setAttribute('aria-current', view === el.dataset.view ? 'page' : 'false');
  }
  try {
    const response = await call({ cmd: 'report', ...state });
    if (seq !== revision) return;
    data = response;
    settings = Object.fromEntries((data.settings || []).map(v => [v.key, v.value]));
    const blockedCount = (data.apps || []).filter(a => a.blocked).length;
    renderNav(blockedCount);
    for (const el of document.querySelectorAll('#nav button')) {
      el.setAttribute('aria-current', view === el.dataset.view ? 'page' : 'false');
    }
    const appObj = (data.apps || []).find(a => a.id === app);
    $('#context').innerHTML = appObj
      ? `${go('apps', '← Aplicaciones')} · ${esc(appObj.name)}`
      : 'ESTE EQUIPO';
    $('#healthText').textContent = settings.sensor || 'Servicio conectado';
    const dot = $('#health .dot');
    const incomplete = !settings.sensor || settings.sensor === 'Iniciando';
    dot.className = `dot ${incomplete ? 'warn' : ''}`;
    const samples = data.samples || [];
    const latest = samples.find(s => s.ts === data.now) || samples[samples.length - 1];
    if (latest) {
      $('#liveSpeed').textContent = `↓ ${bytes(latest.rx)}/s · ↑ ${bytes(latest.tx)}/s`;
      $('#liveChip').hidden = false;
    } else {
      $('#liveChip').hidden = true;
    }
    $('#banner').innerHTML = incomplete || data.issues[0]?.ts > data.now - 300
      ? `<div class="note between"><span>${esc(data.issues[0]?.note || 'Iniciando la monitorización…')}</span>${go('settings', 'Detalles')}</div>`
      : '';
    const positions = Array.from(main.querySelectorAll('.scroll'), n => n.scrollTop);
    main.innerHTML = ({ home, apps, map: mapView, history, alerts, files, settings: preferences })[view]();
    main.querySelectorAll('.scroll').forEach((node, i) => node.scrollTop = positions[i] || 0);
  } catch (err) {
    if (seq !== revision) return;
    $('#healthText').textContent = 'Sin conexión';
    $('#health .dot').className = 'dot off';
    $('#liveChip').hidden = true;
    $('#banner').innerHTML = '';
    main.innerHTML = `<section><h2>Monitor no disponible</h2><p>${esc(err)}</p><p>En Windows comprueba la tarea PulsoAgent. En Linux revisa pulso.service y el acceso del usuario al grupo pulso.</p><button type="button" class="primary" data-retry="1">Volver a conectar</button></section>`;
  } finally {
    if (seq === revision) $('#reload').classList.remove('spin');
  }
}

renderNav(0);
function theme(v) {
  document.documentElement.style.colorScheme = v;
  localStorage.setItem('theme', v);
  $('#themeIcon').innerHTML = icon(v === 'dark' ? 'sun' : 'moon');
  $('#themeText').textContent = v === 'dark' ? 'Tema claro' : 'Tema oscuro';
}
theme(localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'));
$('#theme').onclick = () => theme(localStorage.getItem('theme') === 'dark' ? 'light' : 'dark');
$('#reload').onclick = refresh;

document.addEventListener('click', async e => {
  if (e.target.id === 'pruneBtn') {
    if (await confirmAction('Limpiar registros vencidos', 'Se eliminarán los registros que superen el período de retención configurado.')) {
      await update({ cmd: 'prune' }, 'Limpieza completada');
    }
    return;
  }
  if (e.target.id === 'refreshIntelBtn') {
    await update({ cmd: 'refresh' }, 'Actualización iniciada en segundo plano');
    return;
  }
  if (e.target.id === 'csvApps') {
    exportCsv('pulso-aplicaciones.csv', ['Aplicación', 'Ruta', 'Rutas', 'Recibido (B)', 'Enviado (B)', 'Total (B)', 'Bloqueada', 'Captura'],
      filteredApps().map(a => [a.name, a.path, a.routes, a.rx, a.tx, total(a), a.blocked ? 'Sí' : 'No', modes[a.mode]]));
    return;
  }
  if (e.target.id === 'csvFlows') {
    exportCsv('pulso-conexiones.csv', ['Fecha', 'Aplicación', 'PID', 'IP', 'Puerto', 'Protocolo', 'Ruta', 'País', 'Recibido (B)', 'Enviado (B)'],
      (data.flows || []).map(f => [date(f.ts), f.name, f.pid, f.ip, f.port, f.proto, f.route, country(f.country), f.rx, f.tx]));
    return;
  }
  if (e.target.id === 'csvFiles') {
    exportCsv('pulso-archivos.csv', ['Fecha', 'Aplicación', 'PID', 'Acción', 'Ruta'],
      (data.files || []).map(f => [date(f.ts), f.name, f.pid, opNames[f.op] || f.op, f.path]));
    return;
  }
  if (e.target.id === 'copyPath' || e.target.id === 'copyMcp') {
    try { await navigator.clipboard.writeText(e.target.dataset.copy || ''); toast(e.target.id === 'copyMcp' ? 'Configuración MCP copiada' : 'Ruta copiada'); }
    catch { toast('No se pudo copiar'); }
    return;
  }

  const pBtn = e.target.closest('#period button[data-period]');
  if (pBtn) { state.period = pBtn.dataset.period; state.offset = 0; await refresh(); return; }

  const afBtn = e.target.closest('[data-appfilter]');
  if (afBtn) {
    appFilter = afBtn.dataset.appfilter;
    for (const b of document.querySelectorAll('[data-appfilter]')) b.setAttribute('aria-pressed', String(b === afBtn));
    $('#appList').innerHTML = appTable(filteredApps());
    return;
  }

  const rBtn = e.target.closest('[data-route]');
  if (rBtn) { state.route = rBtn.dataset.route; state.offset = 0; await refresh(); return; }

  const opBtn = e.target.closest('[data-op]');
  if (opBtn) { state.op = Number(opBtn.dataset.op); state.offset = 0; await refresh(); return; }

  const el = e.target.closest('[data-view],[data-app],[data-country],[data-step],[data-retry],[data-action]');
  if (!el) return;
  const a = el.dataset;
  if (a.action) {
    const msg = {
      block: 'Se interrumpirá el acceso a Internet de esta aplicación. También puede afectar a la red local.',
      restore: 'La aplicación volverá a conectarse. Un nuevo intento hacia una IP de riesgo puede aislarla de nuevo.',
      allow: 'Se restaurará Internet y se permitirá esta IP para la aplicación durante 15 minutos. Podría ser peligrosa.'
    };
    if (await confirmAction(data.apps.find(x => x.id === +a.id)?.name || 'Revisar acceso', msg[a.action])) {
      await update({ cmd: a.action, app: +a.id, alert: +a.alert || 0 });
    }
    return;
  }
  if ('country' in a) { state.filter = a.country; state.offset = 0; }
  else if (a.step) { state.offset = Math.max(0, state.offset + Number(a.step)); }
  else if (!a.retry) {
    Object.assign(state, { view: a.view || 'apps', app: Number(a.id || a.app || 0), filter: '', route: '', q: '', op: -1, offset: 0, path: '' });
    search = '';
    window.scrollTo(0, 0);
  }
  await refresh();
});

main.addEventListener('input', e => {
  if (e.target.id === 'search') {
    search = e.target.value;
    $('#appList').innerHTML = appTable(filteredApps());
  }
});

main.addEventListener('change', async e => {
  if (e.target.id === 'appSort') {
    appSort = e.target.value;
    $('#appList').innerHTML = appTable(filteredApps());
    return;
  }
  if (e.target.id === 'flowSearch') {
    state.q = e.target.value.trim();
    state.offset = 0;
    await refresh();
    return;
  }
  if (e.target.id === 'capture') {
    const mode = Number(e.target.value);
    if (mode === 0 || await confirmAction('Activar captura', 'Se guardarán paquetes locales que pueden contener información privada. El uso de disco puede crecer rápidamente.')) {
      await update({ cmd: 'capture', app: state.app, mode });
    } else {
      refresh();
    }
  }
});

main.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'pathForm') { state.path = $('#path').value; state.offset = 0; refresh(); return; }
  const f = new FormData(e.target);
  if (Number(f.get('years')) < Number(settings.years || 2) && !await confirmAction('Reducir historial', 'En la próxima limpieza se eliminarán los registros y capturas que superen el nuevo período.')) return;
  const req = { cmd: 'settings', ...Object.fromEntries(f), years: Number(f.get('years')) };
  for (const k of ['files', 'protect', 'notify', 'online']) req[k] = f.has(k);
  await update(req);
});

main.addEventListener('mousemove', e => {
  const tipNode = e.target.closest('[data-tip]');
  if (tipNode) {
    showTip(e.clientX, e.clientY, esc(tipNode.dataset.tip));
    return;
  }
  const chart = e.target.closest('.chartWrap[data-chart="speed"]');
  if (chart && data?.samples) {
    const svg = chart.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const idx = Math.max(0, Math.min(59, Math.round(59 * (e.clientX - rect.left) / (rect.width || 1))));
    const ts = data.now - 59 + idx;
    const s = data.samples.find(x => x.ts === ts) || { rx: 0, tx: 0 };
    const line = svg.querySelector('.crosshair');
    if (line) { line.setAttribute('x1', idx); line.setAttribute('x2', idx); line.setAttribute('visibility', 'visible'); }
    showTip(e.clientX, e.clientY, `<b>${esc(shortTime(ts))}</b><br>↓ ${bytes(s.rx)}/s · ↑ ${bytes(s.tx)}/s`);
    return;
  }
  hideTip();
});
main.addEventListener('mouseleave', () => {
  hideTip();
  for (const l of main.querySelectorAll('.crosshair')) l.setAttribute('visibility', 'hidden');
});

document.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    if (e.key === 'Enter' && document.activeElement.id === 'flowSearch') {
      state.q = document.activeElement.value.trim(); state.offset = 0; refresh();
    }
    return;
  }
  if (e.key >= '1' && e.key <= '7') {
    Object.assign(state, { view: viewKeys[Number(e.key) - 1], app: 0, filter: '', route: '', q: '', op: -1, offset: 0, path: '' });
    refresh();
  } else if (e.key.toLowerCase() === 'r') {
    refresh();
  } else if (e.key === 'Escape' && state.app > 0 && !$('#question').open) {
    state.app = 0; state.offset = 0; refresh();
  }
});

refresh();
setInterval(() => {
  if (!document.hidden && !tipLock && !$('#question').open && ['home', 'apps', 'alerts'].includes(state.view) && !state.offset && !main.contains(document.activeElement) && !window.getSelection().toString()) {
    refresh();
  }
}, 3000);
