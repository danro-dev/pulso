'use strict';
const $ = s => document.querySelector(s), main = $('#content'), tip = $('#tip');
const views = {
  home: ['Resumen', '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'],
  apps: ['Aplicaciones', '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'],
  map: ['Destinos', '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18Z"/>'],
  analysis: ['Análisis', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l5-5"/><circle cx="12" cy="12" r="1.3"/>'],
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
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m18 13-6 6-6-6"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  sortNone: '<path d="m8 9 4-4 4 4"/><path d="m16 15-4 4-4-4"/>',
  sortAsc: '<path d="m8 14 4-4 4 4"/>',
  sortDesc: '<path d="m8 10 4 4 4-4"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  alertTriangle: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>'
};
const icon = (name, cls = '') => icons[name] ? `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>` : '';
const avatarClass = name => {
  let h = 0;
  for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 6 ? `av${h % 6}` : '';
};

const appIconCache = new Map();
const appIconRequested = new Set();

const brandIcons = {
  gemini: {
    bg: 'linear-gradient(135deg,#2563eb26,#8b5cf626,#06b6d426)',
    fg: '#3b82f6',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gemG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="50%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#06b6d4"/></linearGradient></defs><path fill="url(#gemG)" d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10Z"/></svg>'
  },
  antigravity: {
    bg: 'linear-gradient(135deg,#2563eb26,#06b6d426)',
    fg: '#2563eb',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M12 3 4.5 19.5l7.5-4 7.5 4L12 3Z"/><circle cx="12" cy="12" r="2.1" fill="#06b6d4"/></svg>'
  },
  microsoft: {
    bg: '#0078d41f',
    fg: '#0078d4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.2" fill="#f25022"/><rect x="13" y="3" width="8" height="8" rx="1.2" fill="#7fba00"/><rect x="3" y="13" width="8" height="8" rx="1.2" fill="#00a4ef"/><rect x="13" y="13" width="8" height="8" rx="1.2" fill="#ffb900"/></svg>'
  },
  edge: {
    bg: '#0078d421',
    fg: '#0078d4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.5 14.2c-1 2.9-3.9 5-7.4 5-4.3 0-7.8-3.3-7.8-7.4 0-3.2 2.1-6 5.1-7-1.9 1.6-2.4 4.3-1 6.3 1.2 1.7 3.5 2.2 5.4 1.2.9-.5 1.8-.3 2.3.5.4.6.2 1.4-.5 1.8-1.5.9-3.5 1-5 .2 1.6 1.8 4.4 2.1 6.5.8 1-.6 2.1-.2 2.4.6ZM12 3a9 9 0 0 0-8.9 7.8C4.4 6.6 8.3 4 12.6 4.4c3.9.4 7 3.6 7.3 7.5a5 5 0 0 0-4.9-4.1c-2.6 0-4.7 1.8-5 4.2.5-1.5 2-2.5 3.7-2.5 2.3 0 4.2 1.8 4.2 4.1 0 .2 0 .4-.1.6 1.4-.7 2.4-2.1 2.4-3.7A8.5 8.5 0 0 0 12 3Z"/></svg>'
  },
  chrome: {
    bg: '#4285f41f',
    fg: '#4285f4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.6" fill="currentColor"/><path stroke="currentColor" stroke-width="2" d="M12 8.4h8.2M8.9 13.8l-4.1-7M15.1 13.8l-4.1 7"/></svg>'
  },
  code: {
    bg: '#007acc21',
    fg: '#007acc',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m17.5 3-7.4 6.8L5.4 6 3.5 7.4l4.7 4.6-4.7 4.6L5.4 18l4.7-3.8 7.4 6.8 3-1.5V4.5L17.5 3Zm-.5 4.7v8.6l-4.9-4.3 4.9-4.3Z"/></svg>'
  },
  chatgpt: {
    bg: '#10a37f1f',
    fg: '#10a37f',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 3.5a3.7 3.7 0 0 1 3.2 1.9 3.7 3.7 0 0 1 4.4 4.8 3.7 3.7 0 0 1 0 5.6 3.7 3.7 0 0 1-4.4 4.8 3.7 3.7 0 0 1-6.4 0 3.7 3.7 0 0 1-4.4-4.8 3.7 3.7 0 0 1 0-5.6 3.7 3.7 0 0 1 4.4-4.8A3.7 3.7 0 0 1 12 3.5Zm0 5.2-2.9 1.7v3.3l2.9 1.7 2.9-1.7v-3.3L12 8.7Z"/></svg>'
  },
  claude: {
    bg: '#d977571f',
    fg: '#d97757',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5 4.2 16.5M6.5 4.8l11 14.4M17.5 4.8l-11 14.4"/></svg>'
  },
  firefox: {
    bg: '#ff71391f',
    fg: '#ff7139',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 21a9 9 0 1 0-7.7-4.3"/><path fill="currentColor" d="M14.5 7.5c2.2 1.4 3.5 3.7 3.5 6a6 6 0 1 1-11.2-3c.8-1.4 2.3-2.3 4-2.5-.6 1.1-.3 2.5.8 3.2 1.2.8 2.8.2 3.2-1.2.2-.9 0-1.8-.3-2.5Z"/></svg>'
  },
  brave: {
    bg: '#fb542b1f',
    fg: '#fb542b',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 3 7 3.5-1.5 9.5L12 21l-5.5-5L5 6.5 12 3Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="m9 10 3 2 3-2m-3 2v4"/></svg>'
  },
  discord: {
    bg: '#5865f21f',
    fg: '#5865f2',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M8 6.5c2.6-.7 5.4-.7 8 0l2.2 2c1.2 2.8 1.5 5.8.8 8.7l-3.3 1.5-1.2-1.8c-1.6.4-3.4.4-5 0l-1.2 1.8L5 17.2c-.7-2.9-.4-5.9.8-8.7l2.2-2Z"/><circle cx="9.5" cy="12.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="12.5" r="1.2" fill="currentColor"/></svg>'
  },
  telegram: {
    bg: '#26a5e41f',
    fg: '#26a5e4',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="m20.5 4.5-17 6.8 5.4 2.1 2.1 5.6 3.2-3.5 4.2 3 2.1-14Z"/><path stroke="currentColor" stroke-width="1.7" d="m8.9 13.4 8.6-6.2"/></svg>'
  },
  whatsapp: {
    bg: '#25d3661f',
    fg: '#1fa855',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M9.5 9.2c.4 2.3 2.6 4.4 4.9 4.8l1.2-1.1"/></svg>'
  },
  spotify: {
    bg: '#1db9541f',
    fg: '#1db954',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M7.5 9.5c3.2-.9 6.6-.6 9.3.8M8.3 12.6c2.6-.7 5.3-.5 7.5.7M9.2 15.6c2-.5 4-.3 5.7.5"/></svg>'
  },
  steam: {
    bg: '#1b28381f',
    fg: '#3b82f6',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="15" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="7.5" cy="15.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m12.3 10.9-3.1 2.9m-5.2-1 2.8 1.5"/></svg>'
  },
  docker: {
    bg: '#2496ed1f',
    fg: '#2496ed',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M3 13.5h15.5c1.5 0 2.5-1 2.5-2.3 0-.8-.5-1.4-1.2-1.7M5 13.5c0 4 3 6.5 7.5 6.5s7.8-2.5 8.3-6.5"/><path fill="currentColor" d="M6 9.5h2.5V12H6zm3.3 0h2.5V12H9.3zm3.3 0h2.5V12h-2.5zM9.3 6.5h2.5V9H9.3zm3.3 0h2.5V9h-2.5z"/></svg>'
  },
  git: {
    bg: '#f050321f',
    fg: '#f05032',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="6.5" r="2" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="7" cy="17.5" r="2" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17" cy="9.5" r="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" d="M7 8.5v7M7 8.5c0 2 3 2 8 1"/></svg>'
  },
  node: {
    bg: '#3399331f',
    fg: '#339933',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="m12 3 7.5 4.3v9.4L12 21l-7.5-4.3V7.3L12 3Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M9.5 14.5V9.5l5 5V9.5"/></svg>'
  },
  python: {
    bg: '#3776ab1f',
    fg: '#3776ab',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.5c-3 0-3.5 1.3-3.5 2.7v2h4.5v1H7.2C5.2 9.2 4 10.6 4 12.8s1 3.6 3 3.6h1.5v-2.2c0-1.6 1.2-2.8 3-2.8h4c1.5 0 2.5-1 2.5-2.5V6.2c0-1.5-1.4-2.7-6-2.7ZM12 20.5c3 0 3.5-1.3 3.5-2.7v-2H11v-1h5.8c2 0 3.2-1.4 3.2-3.6s-1-3.6-3-3.6h-1.5v2.2c0 1.6-1.2 2.8-3 2.8h-4c-1.5 0-2.5 1-2.5 2.5v2.7c0 1.5 1.4 2.7 6 2.7Z"/></svg>'
  },
  rust: {
    bg: '#ea580c1f',
    fg: '#ea580c',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/></svg>'
  },
  vpn: {
    bg: '#7c3aed1f',
    fg: '#7c3aed',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" d="M12 3 4.5 6.5V12c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6.5L12 3Z"/><rect x="9" y="11" width="6" height="4.5" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path fill="none" stroke="currentColor" stroke-width="1.7" d="M10.2 11V9.5a1.8 1.8 0 0 1 3.6 0V11"/></svg>'
  },
  terminal: {
    bg: '#0f172a1f',
    fg: 'var(--ink)',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="m7.5 9.5 3 2.5-3 2.5m5 0h4"/></svg>'
  },
  pulso: {
    bg: 'linear-gradient(135deg,#0d2d6b26,#14e8d226)',
    fg: '#165dcc',
    svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M3 12h3.5l2.5-6.5L12 18.5l2.8-8.5L16.8 12H21"/></svg>'
  }
};

function matchBrand(name, path) {
  const s = `${name || ''} ${path || ''}`.toLowerCase();
  if (/\bgemini\b/.test(s)) return 'gemini';
  if (/antigravity/.test(s)) return 'antigravity';
  if (/msedge|\bedge\b/.test(s)) return 'edge';
  if (/microsoft|windows|svchost|explorer|onedrive|teams|outlook|winword|excel|powerpnt|msmpeng|smartscreen|searchhost|runtimebroker|taskhost|winget|store/.test(s)) return 'microsoft';
  if (/chrome|chromium/.test(s)) return 'chrome';
  if (/vscode|\bcode\.exe\b|\/code$/.test(s)) return 'code';
  if (/chatgpt|openai/.test(s)) return 'chatgpt';
  if (/claude|anthropic/.test(s)) return 'claude';
  if (/firefox/.test(s)) return 'firefox';
  if (/brave/.test(s)) return 'brave';
  if (/discord/.test(s)) return 'discord';
  if (/telegram/.test(s)) return 'telegram';
  if (/whatsapp/.test(s)) return 'whatsapp';
  if (/spotify/.test(s)) return 'spotify';
  if (/steam/.test(s)) return 'steam';
  if (/docker/.test(s)) return 'docker';
  if (/\bgit\b|git-remote/.test(s)) return 'git';
  if (/\bnode(\.exe)?\b/.test(s)) return 'node';
  if (/python/.test(s)) return 'python';
  if (/cargo|rustc/.test(s)) return 'rust';
  if (/tailscale|wireguard|wg-quick|openvpn|nordvpn|protonvpn|mullvad|vpn/.test(s)) return 'vpn';
  if (/powershell|pwsh|cmd\.exe|windowsterminal|\bwt\.exe\b|bash|zsh/.test(s)) return 'terminal';
  if (/pulso/.test(s)) return 'pulso';
  return '';
}

function appIconHtml(a, large = false) {
  const path = String(a?.path || '');
  const sz = large ? ' lg' : '';
  const cached = appIconCache.get(path);
  if (cached) {
    return `<span class="appIco${sz}" data-icon-path="${esc(path)}"><img class="appIcoImg" src="${esc(cached)}" alt=""></span>`;
  }
  const key = matchBrand(a?.name, path);
  if (key && brandIcons[key]) {
    const b = brandIcons[key];
    return `<span class="appIco appIcoBrand${sz}" style="--brand:${b.bg};color:${b.fg}" data-icon-path="${esc(path)}">${b.svg}</span>`;
  }
  const ch = esc((a?.name || '?')[0]?.toUpperCase() || '?');
  return `<span class="initial${sz} ${avatarClass(a?.name)}" data-icon-path="${esc(path)}">${ch}</span>`;
}

async function hydrateAppIcons(list) {
  if (!native || !Array.isArray(list) || !list.length) return;
  const missing = [];
  for (const a of list) {
    const p = String(a?.path || '').trim();
    if (p && !appIconRequested.has(p) && !appIconCache.has(p)) {
      appIconRequested.add(p);
      missing.push(p);
      if (missing.length >= 64) break;
    }
  }
  if (!missing.length) return;
  try {
    const map = await native.invoke('app_icons', { paths: missing });
    if (!map || typeof map !== 'object') return;
    for (const [p, uri] of Object.entries(map)) {
      if (typeof uri === 'string' && uri.startsWith('data:image/')) {
        appIconCache.set(p, uri);
      }
    }
    for (const el of document.querySelectorAll('[data-icon-path]')) {
      const p = el.dataset.iconPath;
      const uri = appIconCache.get(p);
      if (!uri) continue;
      const large = el.classList.contains('lg');
      const wrap = document.createElement('span');
      wrap.className = `appIco${large ? ' lg' : ''}`;
      wrap.dataset.iconPath = p;
      const img = document.createElement('img');
      img.className = 'appIcoImg';
      img.src = uri;
      img.alt = '';
      wrap.appendChild(img);
      el.replaceWith(wrap);
    }
  } catch { /* ignore when running without native icon extractor */ }
}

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
const tableState = {};
const tableRegistry = {};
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
const go = (target, label, app = 0, ico = '', after = false) =>
  `<button type="button" class="link" data-view="${target}" data-id="${app}">${!after && ico ? icon(ico, 'sm') : ''}<span>${esc(label)}</span>${after && ico ? icon(ico, 'sm') : ''}</button>`;
const split = (rx, tx, m = rx + tx) => `<div class="bar"><i style="width:${100 * rx / (m || 1)}%"></i><i style="width:${100 * tx / (m || 1)}%"></i></div>`;
const amounts = r => `<div class="amtPair"><span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(r.rx)}</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(r.tx)}</span></div>`;
const pill = (text, cls = '', ico = '') => `<span class="pill ${cls}">${ico ? icon(ico, 'xs') : ''}${esc(text)}</span>`;
const routePills = r => (r || '').split(',').map(x => x.trim()).filter(Boolean).map(x => pill(x, routeMeta[x]?.[0] || '', routeMeta[x]?.[2] || '')).join(' ') || '<span class="muted">—</span>';

function pages(list) {
  return state.offset || list.length === 80
    ? `<div class="space between"><button type="button" data-step="-80" ${!state.offset ? 'disabled' : ''}>${icon('chevronLeft', 'sm')}Anterior</button><small>Registros ${state.offset + 1}–${state.offset + list.length}</small><button type="button" data-step="80" ${list.length < 80 ? 'disabled' : ''}>Siguiente${icon('chevronRight', 'sm')}</button></div>`
    : '';
}

function smartTable(id, cols, items, opts = {}) {
  const st = tableState[id] || (tableState[id] = { sortCol: opts.sortCol || '', sortDir: opts.sortDir || 'desc', filters: {} });
  tableRegistry[id] = { cols, items, opts };
  const hasFilters = cols.some(c => c.filter);
  const rowsHtml = computeSmartRows(id);
  const headHtml = `<tr class="cols">${cols.map(c => {
    const active = st.sortCol === c.key;
    const sIcon = !c.sortable ? esc(c.label) : `<button type="button" class="thBtn ${active ? 'active' : ''}" data-sort-table="${id}" data-sort-col="${c.key}"><span>${esc(c.label)}</span>${icon(active ? (st.sortDir === 'asc' ? 'sortAsc' : 'sortDesc') : 'sortNone', 'xs')}</button>`;
    return `<th class="${c.num ? 'num' : ''}">${sIcon}</th>`;
  }).join('')}</tr>`;
  const filterRow = hasFilters ? `<tr class="colFilters">${cols.map(c => {
    const val = st.filters[c.key] || '';
    if (!c.filter) return '<th></th>';
    if (c.filter === 'select') {
      const optsList = c.options || [...new Set(items.map(x => String(c.value ? c.value(x) : x[c.key] ?? '')).filter(Boolean))];
      return `<th><select class="colFilter" data-col-table="${id}" data-col-filter="${c.key}" aria-label="Filtrar ${esc(c.label)}"><option value="">Todos</option>${optsList.map(o => `<option value="${esc(o)}" ${val === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></th>`;
    }
    return `<th><input class="colFilter" data-col-table="${id}" data-col-filter="${c.key}" placeholder="Filtrar…" aria-label="Filtrar ${esc(c.label)}" value="${esc(val)}"></th>`;
  }).join('')}</tr>` : '';

  return items.length
    ? `<div class="scroll"><table data-smart-table="${id}"><thead>${headHtml}${filterRow}</thead><tbody>${rowsHtml}</tbody></table></div>`
    : empty(opts.emptyText || 'Sin registros en este período');
}

function computeSmartRows(id) {
  const reg = tableRegistry[id];
  const st = tableState[id];
  if (!reg || !st) return '';
  const { cols, items, opts } = reg;
  const filtered = items.filter(item => cols.every(c => {
    const f = (st.filters[c.key] || '').trim().toLowerCase();
    if (!f) return true;
    const raw = String(c.value ? c.value(item) : item[c.key] ?? '').toLowerCase();
    return c.filter === 'select' ? raw.split(',').some(x => x.trim() === f) || raw === f : raw.includes(f);
  }));
  const sc = cols.find(c => c.key === st.sortCol);
  const sorted = sc ? [...filtered].sort((a, b) => {
    const va = sc.sortVal ? sc.sortVal(a) : (sc.value ? sc.value(a) : a[sc.key]);
    const vb = sc.sortVal ? sc.sortVal(b) : (sc.value ? sc.value(b) : b[sc.key]);
    const cmp = (typeof va === 'number' && typeof vb === 'number')
      ? va - vb
      : String(va ?? '').localeCompare(String(vb ?? ''), 'es', { numeric: true });
    return st.sortDir === 'asc' ? cmp : -cmp;
  }) : filtered;
  if (!sorted.length) return `<tr><td colspan="${cols.length}">${empty('Sin coincidencias con el filtro de columna')}</td></tr>`;
  return sorted.map(item => `<tr ${opts.rowAttrs ? opts.rowAttrs(item) : ''}>${cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.render(item)}</td>`).join('')}</tr>`).join('');
}

function refreshSmartTableBody(id) {
  const tbl = document.querySelector(`table[data-smart-table="${id}"]`);
  if (!tbl) return;
  const st = tableState[id];
  tbl.querySelector('tbody').innerHTML = computeSmartRows(id);
  for (const btn of tbl.querySelectorAll('thead tr.cols .thBtn')) {
    const active = st.sortCol === btn.dataset.sortCol;
    btn.classList.toggle('active', active);
    const svg = btn.querySelector('svg');
    if (svg) svg.innerHTML = icons[active ? (st.sortDir === 'asc' ? 'sortAsc' : 'sortDesc') : 'sortNone'];
  }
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
  return `<div class="mapFrame"><svg class="map ${big ? 'large' : ''}" viewBox="0 0 720 308" role="img" aria-label="Países de las IP contactadas">
    <path stroke="var(--line)" stroke-width=".6" stroke-dasharray="3 4" fill="none" d="M0 77H720M0 154H720M0 231H720M180 0V308M360 0V308M540 0V308"/>
    <path fill="var(--blue)" opacity=".2" fill-rule="evenodd" stroke="var(--card)" stroke-width=".7" d="${atlas.path}"/>
    ${top.map(x => {
      const [a, b] = atlas.points[x.country], r = 4 + Math.sqrt(total(x) / max) * 9;
      const active = state.filter === x.country;
      return `<g class="countryNode" data-country="${esc(x.country)}" data-tip="${esc(country(x.country))} · Recibido ${bytes(x.rx)} · Enviado ${bytes(x.tx)}">
        <circle cx="${a}" cy="${b}" r="${r * 1.9}" fill="var(--blue)" opacity="${active ? '.34' : '.17'}"/>
        <circle class="bubble" cx="${a}" cy="${b}" r="${r}" fill="${active ? 'var(--green)' : 'var(--blue)'}" stroke="var(--edge)" stroke-width="${active ? '2.5' : '1.8'}"/>
      </g>`;
    }).join('')}
  </svg></div>`;
}

function appTable(id, list) {
  const maxApp = Math.max(1, ...list.map(total));
  return smartTable(id, [
    {
      key: 'name', label: 'Aplicación', sortable: true, filter: 'text',
      value: a => `${a.name} ${a.path}`,
      sortVal: a => a.name,
      render: a => `<div class="appName">${appIconHtml(a, false)}<div style="min-width:0;flex:1"><div class="appTitleRow">${go('apps', a.name, a.id)}${a.blocked ? pill('Bloqueada', 'warn') : ''}</div><div class="miniBar"><i style="width:${Math.max(3, 100 * total(a) / maxApp)}%"></i></div></div></div>`
    },
    {
      key: 'routes', label: 'Ruta', sortable: true, filter: 'select', options: ['VPN', 'Directo', 'Local', 'Túnel'],
      value: a => a.routes || '',
      render: a => routePills(a.routes)
    },
    {
      key: 'rx', label: 'Recibido', num: true, sortable: true,
      sortVal: a => a.rx || 0,
      render: a => `<span class="blue">${bytes(a.rx)}</span>`
    },
    {
      key: 'tx', label: 'Enviado', num: true, sortable: true,
      sortVal: a => a.tx || 0,
      render: a => `<span class="green">${bytes(a.tx)}</span>`
    },
    {
      key: 'total', label: 'Total', num: true, sortable: true,
      sortVal: a => total(a),
      render: a => `<b>${bytes(total(a))}</b>`
    },
    {
      key: 'mode', label: 'Captura', sortable: true, filter: 'select', options: modes,
      value: a => modes[a.mode] || 'Desactivada',
      render: a => pill(modes[a.mode] || 'Desactivada', a.mode === 2 ? 'warn' : a.mode === 1 ? 'direct' : 'local')
    }
  ], list, { sortCol: 'total', sortDir: 'desc', rowAttrs: a => `data-app="${a.id}"` });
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
      <div class="searchWrap"><input id="flowSearch" style="width:215px" placeholder="Buscar IP, puerto o proto" aria-label="Filtrar conexiones" value="${esc(state.q)}">${icon('search')}</div>
      ${list.length ? `<button type="button" id="csvFlows">${icon('download')}Exportar CSV</button>` : ''}
    </div>
  </div>`;
  const tbl = smartTable('flows', [
    { key: 'ts', label: 'Fecha', sortable: true, sortVal: r => r.ts, render: r => date(r.ts) },
    {
      key: 'name', label: 'Proceso', sortable: true, filter: 'text',
      value: r => `${r.name} ${r.pid} ${r.service || ''}`,
      render: r => {
        const appObj = (data.apps || []).find(a => a.id === r.app) || { name: r.name, path: r.path || r.name };
        return `<div class="inline" style="gap:8px;flex-wrap:nowrap">${appIconHtml(appObj, false)}<div style="min-width:0">${go('apps', r.name, r.app)}<div><small>PID ${r.pid} ${esc(r.service)}</small></div></div></div>`;
      }
    },
    {
      key: 'ip', label: 'Destino', sortable: true, filter: 'text',
      value: r => `${r.ip}:${r.port} ${country(r.country)}`,
      render: r => `<span class="mono">${esc(r.ip)}:${r.port}</span><br><small>${esc(country(r.country))}</small>`
    },
    {
      key: 'proto', label: 'Protocolo', sortable: true, filter: 'text',
      value: r => `${r.proto} ${r.service_label || ''} ${r.local}:${r.src}`,
      render: r => `${pill(r.service_label ? `${r.proto} · ${r.service_label}` : r.proto, 'local')}<br><small>${esc(r.local)}:${r.src}</small>`
    },
    {
      key: 'route', label: 'Ruta', sortable: true, filter: 'select', options: ['VPN', 'Directo', 'Local', 'Túnel'],
      value: r => r.route || '',
      render: r => routePills(r.route)
    },
    {
      key: 'total', label: 'Tráfico', num: true, sortable: true,
      sortVal: r => (r.rx || 0) + (r.tx || 0),
      render: r => `<span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(r.rx)}</span><br><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(r.tx)}</span>`
    }
  ], list, { sortCol: 'ts', sortDir: 'desc' });
  return `<section>${title('Conexiones', extra || '<small>Muestras agregadas por segundo</small>')}${controls}${tbl}${pages(list)}</section>`;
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
    <section>${title('Tráfico en vivo', `<div class="inline">${pill('Descarga', 'direct', 'arrowDown')}${pill('Subida', 'ok', 'arrowUp')}<span class="tag">60 s</span></div>`)}
      ${speed()}</section>
    <section>${title('Destinos globales', go('map', 'Ver mapa', 0, 'chevronRight', true))}${world()}
      ${list.length ? list.slice(0, 4).map(c => `<div class="between" style="margin-top:8px"><div class="inline" style="gap:8px"><span class="ccBadge">${esc(c.country || '—')}</span><div><b>${esc(country(c.country))}</b><div class="miniBar"><i style="width:${Math.max(4, 100 * total(c) / maxC)}%"></i></div></div></div>${amounts(c)}</div>`).join('') : '<p>Aún no hay destinos geolocalizados.</p>'}
      <small class="space" style="display:block">IP Geolocation by DB-IP · Natural Earth</small></section>
  </div>
  ${blocked.length ? `<div class="note between"><b>${blocked.length} ${blocked.length === 1 ? 'aplicación con bloqueo solicitado' : 'aplicaciones con bloqueo solicitado'}</b>${go('alerts', 'Revisar en Cuarentena', 0, 'chevronRight', true)}</div>` : ''}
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
  <section>${title('Principales aplicaciones', go('apps', 'Ver todas', 0, 'chevronRight', true))}${appTable('homeApps', data.apps.slice(0, 6))}</section>
  <section>${title('Adaptadores de red', '<small>Contadores del sistema, incluidos los túneles</small>')}${smartTable('adapters', [
    { key: 'name', label: 'Interfaz', sortable: true, filter: 'text', render: a => `<b>${esc(a.name)}</b>` },
    { key: 'route', label: 'Tipo', sortable: true, filter: 'select', render: a => routePills(a.route) },
    { key: 'rx', label: 'Recibido', num: true, sortable: true, sortVal: a => a.rx || 0, render: a => `<span class="blue">${bytes(a.rx)}</span>` },
    { key: 'tx', label: 'Enviado', num: true, sortable: true, sortVal: a => a.tx || 0, render: a => `<span class="green">${bytes(a.tx)}</span>` }
  ], data.interfaces || [], { sortCol: 'rx', sortDir: 'desc' })}</section>`;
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
    <div id="appList">${appTable('appsMain', list)}</div></section>${flowTable()}`;
  }
  const topCountries = (data.countries || []).filter(c => c.country).slice(0, 5);
  return `<section>
    ${row(go('apps', 'Aplicaciones', 0, 'chevronLeft'), `<div class="inline">${routePills(a.routes)}${a.blocked ? pill('Bloqueo activo', 'warn') : pill('Permitida', 'ok')}</div>`)}
    <div class="inline space" style="gap:14px">
      ${appIconHtml(a, true)}
      <div style="min-width:0;flex:1">
        <h2>${esc(a.name)}</h2>
        <div class="inline" style="margin-top:4px"><span class="mono muted">${esc(a.path)}</span><button type="button" class="link" id="copyPath" data-copy="${esc(a.path)}">${icon('copy', 'sm')}Copiar ruta</button></div>
      </div>
    </div>
    <div class="kpiGrid space" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      <div class="kpi"><div class="kpiHead"><small>Total</small><span class="kpiIcon">${icon('activity')}</span></div><div class="kpiValue">${bytes(total(a))}</div></div>
      <div class="kpi"><div class="kpiHead"><small>Recibido</small><span class="kpiIcon">${icon('arrowDown')}</span></div><div class="kpiValue blue">${bytes(a.rx)}</div></div>
      <div class="kpi"><div class="kpiHead"><small>Enviado</small><span class="kpiIcon green">${icon('arrowUp')}</span></div><div class="kpiValue green">${bytes(a.tx)}</div></div>
    </div>
    <div class="rule between">
      <div><b>Captura de paquetes</b><p>${['Se conservan las estadísticas y las conexiones.', 'Tras una alerta se capturan hasta cinco minutos de actividad observable.', 'Se guardan los paquetes atribuibles a este programa. El uso de disco puede ser elevado.'][a.mode]}</p></div>
      <select id="capture" aria-label="Captura de paquetes">${modes.map((m, i) => `<option value="${i}" ${i === a.mode ? 'selected' : ''}>${m}</option>`).join('')}</select>
    </div>
    <small>${esc(settings.pcap || 'Linux · hasta 2048 bytes por paquete. Windows · requiere Npcap.')}</small>
    <div class="rule between">
      <button type="button" class="${a.blocked ? 'primary' : 'danger'}" data-action="${a.blocked ? 'restore' : 'block'}" data-id="${a.id}">${icon(a.blocked ? 'shieldCheck' : 'shieldBan')}${a.blocked ? 'Restaurar Internet' : 'Bloquear Internet'}</button>
      <div class="inline">${go('files', 'Archivos', a.id)}${go('history', 'Historial', a.id)}${go('map', 'Destinos', a.id)}${go('analysis', 'Análisis', a.id)}</div>
    </div>
    ${a.status ? `<p class="space">${esc(a.status)}</p>` : ''}
  </section>
  <div class="grid">
    <section>${title('Tráfico en vivo (60 s)')}${speed()}</section>
    <section>${title('Destinos de esta aplicación', go('map', 'Ver mapa', a.id, 'chevronRight', true))}${topCountries.length ? topCountries.map(c => row(`<span class="inline" style="gap:8px"><span class="ccBadge">${esc(c.country || '—')}</span><b>${esc(country(c.country))}</b></span>`, amounts(c))).join('') : empty('Sin destinos externos en este período')}</section>
  </div>
  ${flowTable()}
  <section>${title('Paquetes recientes', '<small>Disección DPI (TLS SNI / DNS / HTTP) + volcado hexadecimal</small>')}${smartTable('packets', [
    { key: 'ts', label: 'Hora', sortable: true, sortVal: x => x.ts, render: x => date(x.ts) },
    { key: 'ip', label: 'IP', sortable: true, filter: 'text', render: x => `<span class="mono">${esc(x.ip)}</span>` },
    { key: 'l7', label: 'DPI / Protocolo', sortable: true, filter: 'text', value: x => `${x.l7 || x.l4 || ''} ${x.host || ''} ${x.summary || ''}`, render: x => `${x.l7 ? pill(x.l7, x.l7 === 'HTTP' ? 'warn' : 'direct') : pill(x.l4 || '—', 'local')}${x.host ? `<div class="mono" style="margin-top:3px">${esc(x.host)}</div>` : ''}${x.summary ? `<small>${esc(x.summary)}</small>` : ''}` },
    { key: 'bytes', label: 'Tamaño', num: true, sortable: true, sortVal: x => x.bytes || 0, render: x => bytes(x.bytes) },
    { key: 'preview', label: 'Volcado', render: x => hexAscii(x.preview) }
  ], data.packets || [], { sortCol: 'ts', sortDir: 'desc' })}</section>`;
}

function mapView() {
  const list = data.countries || [];
  const maxC = Math.max(1, ...list.map(total));
  const grand = Math.max(1, list.reduce((s, c) => s + total(c), 0));
  return `<section>${title('País estimado de las conexiones', state.filter ? `<button type="button" class="chip" data-country="" aria-pressed="true">Filtro: ${esc(country(state.filter))}${icon('x', 'xs')}</button>` : '')}
    ${world(true)}<small>La IP puede corresponder a un intermediario. Haz clic en un país para filtrar. IP Geolocation by DB-IP · Natural Earth.</small>
    ${smartTable('countries', [
      { key: 'country', label: 'País', sortable: true, filter: 'text', value: c => `${c.country} ${country(c.country)}`, render: c => `<div class="inline" style="gap:8px;flex-wrap:nowrap"><span class="ccBadge">${esc(c.country || '—')}</span><div style="min-width:0;flex:1">${c.country ? `<button type="button" class="link" data-country="${esc(c.country)}">${esc(country(c.country))}</button>` : 'Sin determinar'}<div class="miniBar"><i style="width:${Math.max(3, 100 * total(c) / maxC)}%"></i></div></div></div>` },
      { key: 'rx', label: 'Recibido', num: true, sortable: true, sortVal: c => c.rx || 0, render: c => `<span class="blue">${bytes(c.rx)}</span>` },
      { key: 'tx', label: 'Enviado', num: true, sortable: true, sortVal: c => c.tx || 0, render: c => `<span class="green">${bytes(c.tx)}</span>` },
      { key: 'total', label: 'Total', num: true, sortable: true, sortVal: c => total(c), render: c => `<b>${bytes(total(c))}</b>` },
      { key: 'pct', label: 'Cuota', num: true, sortable: true, sortVal: c => total(c), render: c => `${(100 * total(c) / grand).toFixed(1)}%` }
    ], list, { sortCol: 'total', sortDir: 'desc' })}</section>${flowTable()}`;
}

function analysisView() {
  const a = data.analysis || {};
  const s = a.summary || {};
  const protos = a.protocols || [];
  const ports = a.top_ports || [];
  const findings = a.findings || [];
  const scores = a.app_scores || [];
  const hosts = a.decoded_hosts || [];
  const protoColors = { TCP: 'var(--blue)', UDP: 'var(--green)', ICMP: 'var(--vpn)' };
  const circ = 2 * Math.PI * 44;
  let offset = 0;
  const donutSvg = protos.length ? `<div class="donutWrap">
    <svg class="donutSvg" viewBox="0 0 110 110" role="img" aria-label="Distribución por protocolo">
      <circle cx="55" cy="55" r="44" fill="none" stroke="var(--line)" stroke-width="14"/>
      ${protos.map((p, idx) => {
        const len = circ * (p.share_pct || 0) / 100;
        const color = protoColors[p.proto] || ['var(--tunnel)', 'var(--warn)', 'var(--mut)'][idx % 3];
        const seg = `<circle cx="55" cy="55" r="44" fill="none" stroke="${color}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`;
        offset += len;
        return seg;
      }).join('')}
    </svg>
    <div class="donutLegend">${protos.map((p, idx) => {
      const color = protoColors[p.proto] || ['var(--tunnel)', 'var(--warn)', 'var(--mut)'][idx % 3];
      return row(`<span class="inline" style="gap:7px"><span class="dot" style="background:${color}"></span><b>${esc(p.proto)}</b></span>`, `<span>${p.share_pct}% · ${bytes(p.total)}</span>`);
    }).join('')}</div>
  </div>` : empty('Sin muestras de protocolo');

  const maxPort = Math.max(1, ...ports.map(p => p.total || 0));
  const portsHtml = ports.length ? ports.slice(0, 8).map(p => `
    <div style="margin-top:8px">
      ${row(`<span class="inline" style="gap:6px"><b>${p.port}/${esc(p.proto)}</b><small>${esc(p.service)}</small>${p.cleartext ? pill('Sin cifrar', 'warn') : ''}</span>`, `<b>${bytes(p.total)}</b>`)}
      <div class="miniBar" style="max-width:100%"><i style="width:${Math.max(3, 100 * (p.total || 0) / maxPort)}%"></i></div>
    </div>`).join('') : empty('Sin actividad de puertos');

  return `<div class="kpiGrid">
    <div class="kpi"><div class="kpiHead"><small>Hallazgos</small><span class="kpiIcon ${s.findings_count ? 'warn' : 'green'}">${icon(s.findings_count ? 'alertTriangle' : 'shieldCheck')}</span></div><div class="kpiValue ${s.findings_count ? 'warn' : 'green'}">${s.findings_count || 0}</div><small>Anomalías detectadas</small></div>
    <div class="kpi"><div class="kpiHead"><small>Tráfico sin cifrar</small><span class="kpiIcon ${(s.cleartext_bytes || 0) > 0 ? 'warn' : 'green'}">${icon('lock')}</span></div><div class="kpiValue">${bytes(s.cleartext_bytes || 0)}</div><small>${s.cleartext_pct || 0}% del tráfico</small></div>
    <div class="kpi"><div class="kpiHead"><small>IPs únicas</small><span class="kpiIcon">${icon('globe')}</span></div><div class="kpiValue">${s.unique_ips || 0}</div><small>${s.unique_ports || 0} puertos distintos</small></div>
    <div class="kpi"><div class="kpiHead"><small>Hostnames DPI</small><span class="kpiIcon vpn">${icon('activity')}</span></div><div class="kpiValue">${s.decoded_count || 0}</div><small>TLS SNI / DNS / HTTP</small></div>
  </div>
  <section>${title('Hallazgos de comportamiento', '<small>Detección local de anomalías y tráfico en texto plano</small>')}${findings.length ? findings.map(f => `
    <div class="rule between">
      <div style="min-width:0;flex:1">
        <div class="inline">${pill(f.severity === 'high' ? 'Riesgo alto' : f.severity === 'medium' ? 'Atención' : 'Informativo', f.severity === 'high' ? 'danger' : f.severity === 'medium' ? 'warn' : 'direct')}<b>${esc(f.title)}</b><span class="tag">${esc(f.metric)}</span></div>
        <p>${esc(f.detail)}</p>
      </div>
      <div class="inline">${go('apps', 'Inspeccionar', f.app_id)}</div>
    </div>`).join('') : empty('No se detectaron anomalías en este período.')}</section>
  <div class="grid">
    <section>${title('Distribución por protocolo')}${donutSvg}</section>
    <section>${title('Puertos y servicios principales')}${portsHtml}</section>
  </div>
  <section>${title('Matriz de riesgo por aplicación', '<small>Puntuación heurística 0–100 y señales detectadas</small>')}${smartTable('riskMatrix', [
    { key: 'name', label: 'Aplicación', sortable: true, filter: 'text', value: x => `${x.name} ${x.path}`, render: x => go('apps', x.name, x.id) },
    { key: 'level', label: 'Nivel', sortable: true, filter: 'select', options: ['Alto', 'Medio', 'Bajo'], render: x => pill(`${x.level} (${x.risk_score})`, x.level === 'Alto' ? 'danger' : x.level === 'Medio' ? 'warn' : 'ok') },
    { key: 'tx_ratio_pct', label: '% Subida', num: true, sortable: true, sortVal: x => x.tx_ratio_pct || 0, render: x => `${x.tx_ratio_pct}%` },
    { key: 'unique_ips', label: 'IPs / Puertos', num: true, sortable: true, sortVal: x => x.unique_ips || 0, render: x => `${x.unique_ips} / ${x.unique_ports}` },
    { key: 'signals', label: 'Señales', filter: 'text', value: x => (x.signals || []).join(' '), render: x => (x.signals || []).map(sig => pill(sig, 'local')).join(' ') || '<span class="muted">Normal</span>' },
    { key: 'total', label: 'Total', num: true, sortable: true, sortVal: x => x.total || 0, render: x => `<b>${bytes(x.total)}</b>` }
  ], scores, { sortCol: 'risk_score', sortDir: 'desc' })}</section>
  <section>${title('Hostnames decodificados (DPI)', '<small>Extraídos de paquetes capturados con etherparse, tls-parser y simple-dns</small>')}${smartTable('dpiHosts', [
    { key: 'ts', label: 'Hora', sortable: true, sortVal: x => x.ts, render: x => date(x.ts) },
    { key: 'app_name', label: 'Aplicación', sortable: true, filter: 'text', render: x => go('apps', x.app_name, x.app) },
    { key: 'l7', label: 'Protocolo', sortable: true, filter: 'select', render: x => pill(x.l7 || x.l4, x.l7 === 'HTTP' ? 'warn' : 'direct') },
    { key: 'host', label: 'Hostname / SNI / Dominio', sortable: true, filter: 'text', render: x => `<span class="mono">${esc(x.host || x.ip)}</span>` },
    { key: 'summary', label: 'Detalle', filter: 'text', render: x => `<small>${esc(x.summary)}</small>` }
  ], hosts, { sortCol: 'ts', sortDir: 'desc', emptyText: 'Activa la captura Inteligente o Permanente en una aplicación para inspeccionar TLS SNI, DNS y HTTP.' })}</section>`;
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
      const tipText = `${label(m.month)} · Recibido ${bytes(m.rx)} · Enviado ${bytes(m.tx)}`;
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
  <section>${title('Aplicaciones aisladas', settings.platform === 'android' ? `<button type="button" class="${settings.vpnActive === '1' ? '' : 'primary'}" data-android-cmd="toggle_vpn">${icon('shieldCheck', 'sm')}${settings.vpnActive === '1' ? 'Desactivar VPN local' : 'Activar cortafuegos VPN local'}</button>` : '')}${appTable('isolatedApps', blockedApps)}</section>
  <section>${title('Alertas recientes', '<small>Últimos 100 incidentes</small>')}${data.alerts.map(r => {
    const rem = r.until > data.now ? Math.ceil((r.until - data.now) / 60) : 0;
    return `<div class="rule">
      ${row(go('apps', r.name, r.app), `<small>${date(r.ts)}</small>`)}
      <h3 class="space">${esc(r.ip)} · ${r.port} / ${esc(r.proto)} · ${routePills(r.route)}</h3>
      <p>${esc(r.source)} · PID ${r.pid} · ${esc(r.service || 'Servicio sin determinar')}</p>
      <div class="mono muted">${esc(r.path)}</div>
      <p class="warn">${esc(r.action)} · ${bytes(r.bytes)} en el evento detectado</p>
      <div class="inline">${go('files', 'Consultar archivos', r.app)}
        ${r.blocked ? `<button type="button" class="primary" data-action="restore" data-id="${r.app}">${icon('shieldCheck', 'sm')}Restaurar Internet</button><button type="button" data-action="allow" data-id="${r.app}" data-alert="${r.id}">Permitir esta IP 15 min</button>` : rem > 0 ? pill(`Excepción activa · ${rem} min`, 'ok') : pill('Sin bloqueo activo', 'local')}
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
    ${smartTable('files', [
      { key: 'ts', label: 'Fecha', sortable: true, sortVal: f => f.ts, render: f => date(f.ts) },
      { key: 'name', label: 'Aplicación', sortable: true, filter: 'text', value: f => `${f.name} ${f.pid}`, render: f => `${go('apps', f.name, f.app)}<br><small>PID ${f.pid}</small>` },
      { key: 'op', label: 'Acción', sortable: true, filter: 'select', options: opNames, value: f => opNames[f.op] || 'Otro', render: f => pill(opNames[f.op] || 'Otro', opClasses[f.op] || 'local') },
      { key: 'path', label: 'Ruta', sortable: true, filter: 'text', render: f => `<span class="mono">${esc(f.path)}</span>` }
    ], list, { sortCol: 'ts', sortDir: 'desc' })}${pages(list)}</section>`;
}

function mcpBinPath() {
  const isWin = /Windows/i.test(navigator.userAgent) || String(settings.sensor || '').includes('ETW');
  return isWin ? 'C:\\Program Files\\Pulso\\pulso-agent.exe' : '/usr/lib/pulso/pulso-agent';
}

function mcpSnippet() {
  return JSON.stringify({ mcpServers: { pulso: { command: mcpBinPath(), args: ['--mcp'] } } }, null, 2);
}

function mcpPrompt(agent) {
  const bin = mcpBinPath();
  const tools = 'pulso_get_overview, pulso_list_apps, pulso_inspect_app, pulso_list_connections, pulso_list_destinations, pulso_list_files, pulso_list_alerts, pulso_analyze_traffic, pulso_block_app, pulso_restore_app, pulso_allow_alert_ip, pulso_set_capture_mode, pulso_update_risk_rules y pulso_check_update';
  if (agent === 'chatgpt') {
    return `Actúa como analista local de red y seguridad usando el servidor MCP de Pulso en este equipo.\n\nConexión MCP (stdio):\n- Comando: ${bin}\n- Argumentos: --mcp\n\nHerramientas disponibles: ${tools}.\n\nInstrucciones:\n1. Empieza con pulso_get_overview y pulso_analyze_traffic para detectar subidas inusuales, tráfico sin cifrar o destinos desconocidos.\n2. Inspecciona aplicaciones concretas con pulso_inspect_app antes de sugerir cambios.\n3. Pide mi confirmación antes de ejecutar acciones destructivas como pulso_block_app o modificar pulso_update_risk_rules.`;
  }
  if (agent === 'claude') {
    return `Configura en Claude Desktop el servidor MCP local "pulso" (archivo claude_desktop_config.json):\n\n${mcpSnippet()}\n\nCuando te pida auditar mi red:\n- Usa pulso_get_overview, pulso_analyze_traffic y pulso_list_alerts para evaluar riesgos.\n- Detalla hallazgos por aplicación con pulso_inspect_app y pulso_list_connections.\n- Solicita confirmación explícita antes de usar pulso_block_app, pulso_restore_app o pulso_update_risk_rules.`;
  }
  return `Usa el servidor MCP local "pulso" en Antigravity para monitorizar el tráfico y los procesos de este equipo.\n\nRegistro MCP (mcp_config.json):\n${mcpSnippet()}\n\nFlujo recomendado:\n- Diagnóstico: pulso_get_overview + pulso_analyze_traffic + pulso_list_destinations.\n- Investigación profunda: pulso_inspect_app, pulso_list_files y pulso_check_update.\n- Respuesta segura: consulta pulso_list_alerts y confirma conmigo antes de aislar una app con pulso_block_app o editar reglas con pulso_update_risk_rules.`;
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
  </div>
  <section>${title('Actualizaciones (Rolling)', `<small>v${esc(data.version || '0.1.0')} (${esc(data.commit || 'dev')})</small>`)}
    ${check('autoUpdate', 'Descargar e instalar actualizaciones automáticamente')}
    <p>Consulta el canal rolling <code>latest</code> en GitHub Releases y verifica cada instalador con SHA-256 antes de instalarlo.</p>
    <div class="between space">
      <div>
        <b>${esc(settings.updateStatus || 'Al día')}</b>
        ${settings.updateLatestCommit ? `<br><small>Última compilación: v${esc(settings.updateLatestVersion || data.version || '0.1.0')} (${esc(settings.updateLatestCommit)})${settings.updateChecked ? ' · ' + date(settings.updateChecked) : ''}</small>` : ''}
        ${settings.updateError ? `<br><small class="warn">${esc(settings.updateError)}</small>` : ''}
      </div>
      <div class="inline">
        <button type="button" id="checkUpdateBtn">${icon('refresh')}Buscar actualizaciones</button>
        ${settings.updateAvailable === '1' ? `<button type="button" class="primary" id="applyUpdateBtn">${icon('download')}Actualizar ahora</button>` : ''}
      </div>
    </div>
  </section>
  <div class="end space"><button type="submit" class="primary">Guardar ajustes</button></div></form>
  <section>${title('Estado del servicio', `<small>Desde ${date(settings.started)}</small>`)}
    <div class="inline space">${pill(settings.sensor || 'Sin sensor de red', 'direct')}${pill(settings.fileSensor || 'Sin sensor de archivos', 'ok')}${settings.pcap ? pill(settings.pcap, 'local') : ''}</div>
    ${settings.platform === 'android' ? `<div class="between space"><span>Apariencia</span><button type="button" id="mobileThemeBtn">${icon(localStorage.getItem('theme') === 'dark' ? 'sun' : 'moon', 'sm')}${localStorage.getItem('theme') === 'dark' ? 'Tema claro' : 'Tema oscuro'}</button></div>` : ''}
    ${data.issues.map(v => `<div class="rule"><small>${date(v.ts)}</small><p>${esc(v.note)}</p></div>`).join('') || '<p class="space">Sin incidencias recientes.</p>'}
  </section>
  ${settings.platform === 'android'
    ? `<section><h2>Monitor móvil Android</h2><p>Pulso mide el tráfico real por aplicación con <code>NetworkStatsManager</code> y aísla aplicaciones localmente mediante <code>VpnService</code> sin requerir root.</p></section>`
    : `<section>${title('Servidor MCP y Prompts para Agentes de IA', `<button type="button" id="copyMcp" data-copy="${esc(mcpJson)}">${icon('copy', 'sm')}Copiar JSON MCP</button>`)}
    <p>Conecta tus asistentes por <code>stdio</code> local para analizar métricas, inspeccionar tráfico DPI y aislar aplicaciones de riesgo. Copia un prompt listo para cada asistente:</p>
    <div class="mcpGrid">
      <div class="mcpCard">
        <div class="mcpCardHead"><span class="mcpBrand chatgpt">${brandIcons.chatgpt.svg}</span><div><h3>ChatGPT</h3><small>Desktop / MCP stdio</small></div></div>
        <p>Prompt con ruta local, herramientas de análisis y reglas de confirmación.</p>
        <button type="button" data-copy-prompt="chatgpt">${icon('copy', 'sm')}Copiar prompt</button>
      </div>
      <div class="mcpCard">
        <div class="mcpCardHead"><span class="mcpBrand claude">${brandIcons.claude.svg}</span><div><h3>Claude</h3><small>Claude Desktop / Code</small></div></div>
        <p>Incluye el bloque JSON para <code>claude_desktop_config.json</code> y flujo de auditoría.</p>
        <button type="button" data-copy-prompt="claude">${icon('copy', 'sm')}Copiar prompt</button>
      </div>
      <div class="mcpCard">
        <div class="mcpCardHead"><span class="mcpBrand antigravity">${brandIcons.antigravity.svg}</span><div><h3>Antigravity</h3><small>Agente local · MCP</small></div></div>
        <p>Configuración para <code>mcp_config.json</code> y diagnóstico completo con DPI.</p>
        <button type="button" class="primary" data-copy-prompt="antigravity">${icon('copy', 'sm')}Copiar prompt</button>
      </div>
    </div>
    <details class="mcpCode"><summary>Ver configuración JSON (<code>stdio</code>)</summary><pre class="hexDump space">${esc(mcpJson)}</pre></details>
  </section>`}`;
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
      ? `${go('apps', 'Aplicaciones', 0, 'chevronLeft')} · ${esc(appObj.name)}`
      : 'ESTE EQUIPO';
    $('#healthText').textContent = settings.sensor || 'Servicio conectado';
    const dot = $('#health .dot');
    const incomplete = !settings.sensor || settings.sensor === 'Iniciando';
    dot.className = `dot ${incomplete ? 'warn' : ''}`;
    const samples = data.samples || [];
    const latest = samples.find(s => s.ts === data.now) || samples[samples.length - 1];
    if (latest) {
      $('#liveSpeed').innerHTML = `<span class="amtVal blue">${icon('arrowDown', 'xs')}${bytes(latest.rx)}/s</span><span class="muted">·</span><span class="amtVal green">${icon('arrowUp', 'xs')}${bytes(latest.tx)}/s</span>`;
      $('#liveChip').hidden = false;
    } else {
      $('#liveChip').hidden = true;
    }
    $('#banner').innerHTML = (settings.platform === 'android' && settings.needsUsagePerm === '1')
      ? `<div class="note between"><span>Concede acceso de uso en Android para medir el tráfico real por aplicación</span><button type="button" class="primary" data-android-cmd="open_usage_settings">Conceder permiso</button></div>`
      : settings.updateAvailable === '1'
        ? `<div class="note between"><span>Nueva actualización rolling disponible: v${esc(settings.updateLatestVersion || data.version || '0.1.0')} (${esc(settings.updateLatestCommit || '')})${settings.updateNotes ? ' · ' + esc(settings.updateNotes) : ''}</span><button type="button" class="primary" data-apply-update="1">${icon('download')}Actualizar ahora</button></div>`
        : (incomplete || data.issues[0]?.ts > data.now - 300
          ? `<div class="note between"><span>${esc(data.issues[0]?.note || 'Iniciando la monitorización…')}</span>${go('settings', 'Detalles')}</div>`
          : '');
    const positions = Array.from(main.querySelectorAll('.scroll'), n => n.scrollTop);
    main.innerHTML = ({ home, apps, map: mapView, analysis: analysisView, history, alerts, files, settings: preferences })[view]();
    main.querySelectorAll('.scroll').forEach((node, i) => node.scrollTop = positions[i] || 0);
    hydrateAppIcons(data.apps || []);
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
  const sortBtn = e.target.closest('button[data-sort-table]');
  if (sortBtn) {
    const id = sortBtn.dataset.sortTable, col = sortBtn.dataset.sortCol;
    const st = tableState[id];
    if (st) {
      st.sortDir = st.sortCol === col ? (st.sortDir === 'asc' ? 'desc' : 'asc') : 'desc';
      st.sortCol = col;
      refreshSmartTableBody(id);
    }
    return;
  }

  if (e.target.id === 'pruneBtn') {
    if (await confirmAction('Limpiar registros vencidos', 'Se eliminarán los registros que superen el período de retención configurado.')) {
      await update({ cmd: 'prune' }, 'Limpieza completada');
    }
    return;
  }
  if (e.target.closest('#refreshIntelBtn')) {
    await update({ cmd: 'refresh' }, 'Actualización iniciada en segundo plano');
    return;
  }
  const androidBtn = e.target.closest('[data-android-cmd]');
  if (androidBtn) {
    await update({ cmd: androidBtn.dataset.androidCmd }, 'Acción solicitada');
    return;
  }
  if (e.target.closest('#mobileThemeBtn')) {
    const next = localStorage.getItem('theme') === 'dark' ? 'light' : 'dark';
    theme(next);
    const b = $('#mobileThemeBtn');
    if (b) b.innerHTML = `${icon(next === 'dark' ? 'sun' : 'moon', 'sm')}${next === 'dark' ? 'Tema claro' : 'Tema oscuro'}`;
    return;
  }
  if (e.target.closest('#checkUpdateBtn')) {
    await update({ cmd: 'check_update' }, 'Comprobando actualizaciones...');
    return;
  }
  if (e.target.closest('#applyUpdateBtn, [data-apply-update]')) {
    if (await confirmAction('Instalar actualización', 'Se descargará, verificará (SHA-256) e instalará la última versión rolling de Pulso. El servicio se reiniciará brevemente.')) {
      try {
        toast('Descargando e instalando actualización...');
        await native.invoke('apply_update', {});
        toast('Instalador iniciado; Pulso se reiniciará en unos segundos.');
      } catch (err) {
        toast(String(err));
      }
    }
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
  const promptBtn = e.target.closest('[data-copy-prompt]');
  if (promptBtn) {
    const agent = promptBtn.dataset.copyPrompt;
    const names = { chatgpt: 'ChatGPT', claude: 'Claude', antigravity: 'Antigravity' };
    try { await navigator.clipboard.writeText(mcpPrompt(agent)); toast(`Prompt para ${names[agent] || 'IA'} copiado`); }
    catch { toast('No se pudo copiar'); }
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
    $('#appList').innerHTML = appTable('appsMain', filteredApps());
    hydrateAppIcons(data.apps || []);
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
  if (e.target.dataset.colFilter) {
    const id = e.target.dataset.colTable, col = e.target.dataset.colFilter;
    if (tableState[id]) {
      tableState[id].filters[col] = e.target.value;
      refreshSmartTableBody(id);
    }
    return;
  }
  if (e.target.id === 'search') {
    search = e.target.value;
    $('#appList').innerHTML = appTable('appsMain', filteredApps());
    hydrateAppIcons(data.apps || []);
  }
});

main.addEventListener('change', async e => {
  if (e.target.dataset.colFilter && e.target.tagName === 'SELECT') {
    const id = e.target.dataset.colTable, col = e.target.dataset.colFilter;
    if (tableState[id]) {
      tableState[id].filters[col] = e.target.value;
      refreshSmartTableBody(id);
    }
    return;
  }
  if (e.target.id === 'appSort') {
    appSort = e.target.value;
    $('#appList').innerHTML = appTable('appsMain', filteredApps());
    hydrateAppIcons(data.apps || []);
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
  for (const k of ['files', 'protect', 'notify', 'online', 'autoUpdate']) req[k] = f.has(k);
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
    showTip(e.clientX, e.clientY, `<b>${esc(shortTime(ts))}</b><br>Recibido ${bytes(s.rx)}/s · Enviado ${bytes(s.tx)}/s`);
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
  if (e.key >= '1' && e.key <= String(viewKeys.length)) {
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
