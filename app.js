// Aves de Chile — consume https://aves.ninjas.cl/api/birds
const API_URL = 'https://aves.ninjas.cl/api/birds';

const state = { birds: [], source: '', view: 'grid', detailCache: new Map() };
const $ = (id) => document.getElementById(id);

// ---------- utilidades ----------
function decode(str) {
  const t = document.createElement('textarea');
  t.innerHTML = String(str ?? '');
  return t.value.replace(/′|&Prime;/g, "'").replace(/[´]/g, "'").replace(/\s+/g, ' ').trim();
}
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Grupo aproximado según la primera palabra del nombre en español (Pato, Gaviota, Picaflor…)
function groupOf(spanish) {
  const first = spanish.split(/[\s\/-]+/)[0];
  const map = { Gaviotín: 'Gaviotín', Pingüino: 'Pingüino', Picaflor: 'Picaflor', Churrete: 'Churrete', Churrín: 'Churrín' };
  return map[first] || first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function normalize(raw) {
  return raw.map((b) => {
    const spanish = decode(b.name?.spanish);
    return {
      uid: b.uid,
      id: parseInt(b.uid, 10) || 0,
      spanish,
      english: decode(b.name?.english),
      latin: decode(b.name?.latin),
      thumb: b.images?.thumb || b.images?.main,
      full: b.images?.full || b.images?.main,
      self: b._links?.self || `${API_URL}/${encodeURIComponent(b.uid)}`,
      sort: b.sort ?? 0,
      group: groupOf(spanish),
    };
  });
}

// ---------- carga ----------
async function load() {
  try {
    const res = await fetch(API_URL, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    state.birds = normalize(data);
    state.source = 'API en vivo';
  } catch (err) {
    console.warn('No se pudo usar la API, se usa la copia local:', err);
    state.birds = normalize(window.BIRDS_FALLBACK || []);
    state.source = 'copia local (API no disponible)';
  }
  renderStats();
  fillGroups();
  render();
}

// ---------- render ----------
function renderStats() {
  const groups = new Set(state.birds.map((b) => b.group));
  const counts = {};
  state.birds.forEach((b) => (counts[b.group] = (counts[b.group] || 0) + 1));
  const [topGroup, topCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || ['—', 0];
  const genera = new Set(state.birds.map((b) => b.latin.split(' ')[0]));
  $('stats').innerHTML = [
    [state.birds.length, 'especies'],
    [genera.size, 'géneros'],
    [groups.size, 'grupos por nombre común'],
    [`${topGroup} (${topCount})`, 'grupo más numeroso'],
  ].map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('');
}

function fillGroups() {
  const counts = {};
  state.birds.forEach((b) => (counts[b.group] = (counts[b.group] || 0) + 1));
  const opts = Object.entries(counts)
    .sort((a, b) => a[0].localeCompare(b[0], 'es'))
    .map(([g, n]) => `<option value="${esc(g)}">${esc(g)} (${n})</option>`).join('');
  $('group').insertAdjacentHTML('beforeend', opts);
}

function filtered() {
  const q = norm($('search').value.trim());
  const g = $('group').value;
  const sort = $('sort').value;
  let list = state.birds.filter((b) =>
    (!g || b.group === g) &&
    (!q || norm(`${b.spanish} ${b.english} ${b.latin}`).includes(q))
  );
  const cmp = {
    spanish: (a, b) => a.spanish.localeCompare(b.spanish, 'es'),
    english: (a, b) => a.english.localeCompare(b.english, 'en'),
    latin: (a, b) => a.latin.localeCompare(b.latin),
    id: (a, b) => a.id - b.id,
    default: (a, b) => a.sort - b.sort,
  }[sort];
  return list.sort(cmp);
}

function render() {
  const list = filtered();
  $('status').textContent = `${list.length} de ${state.birds.length} aves · fuente: ${state.source}`;

  $('grid').innerHTML = list.map((b) => `
    <button class="card" data-uid="${esc(b.uid)}">
      <img class="card__img" src="${esc(b.thumb)}" alt="${esc(b.spanish)}" loading="lazy" onerror="this.style.visibility='hidden'">
      <div class="card__body">
        <div class="card__num">Ficha N° ${b.id}</div>
        <h3>${esc(b.spanish)}</h3>
        <p class="en">${esc(b.english)}</p>
        <p class="lat">${esc(b.latin)}</p>
        <span class="tag">${esc(b.group)}</span>
      </div>
    </button>`).join('');

  $('tbody').innerHTML = list.map((b) => `
    <tr data-uid="${esc(b.uid)}">
      <td>${b.id}</td>
      <td><img src="${esc(b.thumb)}" alt="" loading="lazy"></td>
      <td><b>${esc(b.spanish)}</b></td>
      <td>${esc(b.english)}</td>
      <td><i>${esc(b.latin)}</i></td>
      <td>${esc(b.group)}</td>
    </tr>`).join('');

  $('grid').classList.toggle('hidden', state.view !== 'grid');
  $('tableWrap').classList.toggle('hidden', state.view !== 'table');
}

// ---------- detalle ----------
// El endpoint de detalle puede traer campos extra (hábitat, mapa, estado de conservación…).
// Se muestran los que vengan; si la API no responde, se muestra la ficha básica.
async function fetchDetail(b) {
  if (state.detailCache.has(b.uid)) return state.detailCache.get(b.uid);
  try {
    const res = await fetch(b.self, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = await res.json();
    state.detailCache.set(b.uid, d);
    return d;
  } catch (e) {
    console.warn('Detalle no disponible:', e);
    return null;
  }
}

const text = (v) => (v == null ? '' : typeof v === 'object' ? (v.title || v.name || v.description || '') : decode(String(v).replace(/<[^>]+>/g, ' ')));

function detailHTML(b, d) {
  const facts = [];
  const sections = [];
  let mapImg = '';
  if (d) {
    const add = (label, v) => { const t = text(v); if (t) facts.push([label, t]); };
    add('Orden', d.order); add('Familia', d.family); add('Especie', d.species);
    add('Tamaño', d.size); add('Conservación (UICN)', d.iucn);
    add('Migración', d.migration); add('Dimorfismo sexual', d.dimorphism);
    const sec = (label, v) => { const t = typeof v === 'object' && v ? (v.description || v.title) : v; const s = text(t); if (s && s.length > 30) sections.push([label, s]); };
    sec('Hábitat', d.habitat);
    sec('¿Sabías que…?', d.didyouknow);
    sec('Estado de conservación', d.iucn?.description);
    sec('Descripción', d.description);
    if (d.map?.image) mapImg = `<div class="section"><h4>Mapa de distribución</h4><img class="map" src="${esc(d.map.image)}" alt="Mapa de distribución" loading="lazy"></div>`;
  }
  return `
    <img class="detail__img" src="${esc(b.full)}" alt="${esc(b.spanish)}">
    <div class="detail__body">
      <h2>${esc(b.spanish)}</h2>
      <p class="detail__names">${esc(b.english)} · <i>${esc(b.latin)}</i></p>
      <div class="facts">
        <div class="fact"><small>Ficha N°</small>${b.id}</div>
        <div class="fact"><small>Grupo (nombre común)</small>${esc(b.group)}</div>
        <div class="fact"><small>Género</small><i>${esc(b.latin.split(' ')[0])}</i></div>
        ${facts.map(([l, v]) => `<div class="fact"><small>${esc(l)}</small>${esc(v)}</div>`).join('')}
      </div>
      ${sections.map(([l, v]) => `<div class="section"><h4>${esc(l)}</h4><p>${esc(v)}</p></div>`).join('')}
      ${mapImg}
      ${d ? '' : '<p class="note">No se pudo cargar la ficha ampliada desde la API; se muestra la información básica.</p>'}
      <div class="links">
        <a href="${esc(b.full)}" target="_blank" rel="noopener">Ver foto en alta resolución ↗</a>
        <a href="${esc(b.self)}" target="_blank" rel="noopener">Ver JSON de la ficha ↗</a>
      </div>
    </div>`;
}

async function openDetail(uid) {
  const b = state.birds.find((x) => x.uid === uid);
  if (!b) return;
  $('modalBody').innerHTML = detailHTML(b, null).replace(/<p class="note">.*?<\/p>/, '<p class="note">Cargando ficha ampliada…</p>');
  $('modal').showModal();
  const d = await fetchDetail(b);
  if ($('modal').open) $('modalBody').innerHTML = detailHTML(b, d);
}

// ---------- eventos ----------
$('search').addEventListener('input', render);
$('group').addEventListener('change', render);
$('sort').addEventListener('change', render);
document.querySelectorAll('.view-toggle button').forEach((btn) =>
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    document.querySelectorAll('.view-toggle button').forEach((x) => x.classList.toggle('active', x === btn));
    render();
  })
);
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-uid]');
  if (el) openDetail(el.dataset.uid);
});
$('closeModal').addEventListener('click', () => $('modal').close());
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) $('modal').close(); });

load();
