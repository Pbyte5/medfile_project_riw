/* Vista Documentos médicos, carpetas y visor clínico modal */
import { DOCS_DATA, DOC_FOLDERS } from '../core/state.js';
import { buildLabSummaryHtml } from '../components/lab-summary.js';

let activeDocTag = '';
let activeModalFolder = '';
let selectedFolderColorIdx = 0;

const CREATE_FOLDER_COLORS = [
  { accent: '#0b448e', bg: 'rgba(11, 68, 142, 0.12)', tone: 'pill-info' },
  { accent: '#0c6ca3', bg: 'rgba(12, 108, 163, 0.12)', tone: 'pill-ok' },
  { accent: '#5fb8e8', bg: 'rgba(95, 184, 232, 0.18)', tone: 'pill-info' },
  { accent: '#1d7ed6', bg: 'rgba(29, 126, 214, 0.12)', tone: 'pill-neutral' },
  { accent: '#071A3D', bg: 'rgba(7, 26, 61, 0.12)', tone: 'pill-neutral' },
];

function getFolderMeta(name) {
  const found = DOC_FOLDERS.find(f => f.name.toLowerCase() === String(name || '').toLowerCase());
  if (found) return found;
  return {
    name: name || 'Documento',
    accent: '#0c6ca3',
    bg: 'rgba(12, 108, 163, 0.12)',
    ext: String(name || 'DOC').slice(0, 3).toUpperCase(),
    tone: 'pill-info',
  };
}

function buildDocTagMenu() {
  const wrap = document.getElementById('doc-filter-options');
  if (!wrap) return;
  const counts = new Map();
  DOC_FOLDERS.forEach(f => {
    counts.set(f.name, { count: 0, tone: f.tone || 'pill-info' });
  });
  DOCS_DATA.forEach(d => {
    const tag = d.tipo || 'Documento';
    const prev = counts.get(tag);
    counts.set(tag, { count: (prev?.count || 0) + 1, tone: d.tone || prev?.tone || 'pill-neutral' });
  });

  const allActive = !activeDocTag;
  const itemsHtml = [`
    <button type="button" class="doc-filter-opt ${allActive ? 'active' : ''}" onclick="setDocTagFilter('')">
      <span>Todas las etiquetas</span>
      <span class="doc-filter-count">${DOCS_DATA.length}</span>
    </button>
  `];

  counts.forEach((info, tag) => {
    const isAct = activeDocTag === tag;
    itemsHtml.push(`
      <button type="button" class="doc-filter-opt ${isAct ? 'active' : ''}" onclick="setDocTagFilter('${tag.replace(/'/g, "\\'")}')">
        <span class="pill ${info.tone} doc-type-pill">${tag}</span>
        <span class="doc-filter-count">${info.count}</span>
      </button>
    `);
  });
  wrap.innerHTML = itemsHtml.join('');
}

export function toggleDocTagMenu(ev) {
  if (ev) ev.stopPropagation();
  const pop = document.getElementById('doc-filter-popover');
  const btn = document.getElementById('doc-filter-btn');
  if (!pop) return;
  const wasOpen = pop.classList.contains('open');
  window.closePopovers();
  if (!wasOpen) {
    buildDocTagMenu();
    pop.classList.add('open');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
}

export function setDocTagFilter(tag) {
  activeDocTag = tag || '';
  const btn = document.getElementById('doc-filter-btn');
  const lbl = document.getElementById('doc-filter-label');
  if (btn) btn.classList.toggle('active', Boolean(activeDocTag));
  if (lbl) {
    lbl.textContent = activeDocTag;
    lbl.classList.toggle('hidden', !activeDocTag);
  }
  window.closePopovers();
  renderDocs();
}

export function clearDocFilters() {
  const inp = document.getElementById('doc-search');
  if (inp) inp.value = '';
  setDocTagFilter('');
}

function buildDocRowHtml(d, idx, compact = false) {
  const tag = d.tipo || 'Documento';
  const meta = getFolderMeta(tag);
  return `
    <div class="dbx-file-row doc-row" role="button" tabindex="0" onclick="openDocViewer(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDocViewer(${idx});}">
      <span class="dbx-file-icon" style="color:${meta.accent};background:${meta.bg};">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <small>${meta.ext}</small>
      </span>
      <div class="dbx-file-body">
        <div class="dbx-file-title">${d.title}</div>
        <div class="dbx-file-sub">${compact ? d.sub : `MedFiles / ${tag} · ${d.sub}`}</div>
      </div>
      ${compact ? '' : `<span class="pill ${d.tone || meta.tone} doc-type-pill">${tag}</span>`}
      <div class="dbx-file-actions">
        <button type="button" class="dbx-action-circle subtle" title="Vista previa" aria-label="Vista previa de ${d.title}" onclick="event.stopPropagation(); openDocViewer(${idx})">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button type="button" class="dbx-action-circle primary" title="Descargar" aria-label="Descargar ${d.title}" onclick="event.stopPropagation(); downloadDoc(${idx})">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        </button>
        <button type="button" class="dbx-action-circle danger" title="Eliminar archivo" aria-label="Eliminar ${d.title}" onclick="deleteDoc(${idx}, event)">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    </div>
  `;
}

function renderDocStorageAndFolders() {
  const usedEl = document.getElementById('dbx-storage-used');
  const fillEl = document.getElementById('dbx-storage-fill');
  const foldersEl = document.getElementById('docs-folders');
  const clearBtn = document.getElementById('dbx-clear-folder-btn');

  const count = DOCS_DATA.length;
  const approxMb = (count * 4.6).toFixed(1);
  if (usedEl) {
    usedEl.textContent = `${count} ${count === 1 ? 'archivo' : 'archivos'} · ${approxMb} MB`;
  }
  if (fillEl) {
    fillEl.style.width = `${Math.min(92, Math.max(8, count * 7))}%`;
  }
  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !activeDocTag);
  }
  if (!foldersEl) return;

  const grouped = new Map();
  DOC_FOLDERS.forEach(f => grouped.set(f.name, []));
  DOCS_DATA.forEach(d => {
    const tag = d.tipo || 'Documento';
    if (!grouped.has(tag)) grouped.set(tag, []);
    grouped.get(tag).push(d);
  });

  if (!grouped.size) {
    foldersEl.innerHTML = '<div class="doc-empty-state"><span>No hay carpetas creadas. Usa "+ Nueva carpeta" para empezar.</span></div>';
    return;
  }

  const folderCards = [];
  grouped.forEach((docs, tag) => {
    const meta = getFolderMeta(tag);
    const latest = docs[0]?.sub?.split('·')[0]?.trim() || 'Vacía';
    const safeTag = tag.replace(/'/g, "\\'");
    folderCards.push(`
      <div class="dbx-folder-card" role="button" tabindex="0" onclick="openDocFolder('${safeTag}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDocFolder('${safeTag}');}">
        <div class="dbx-folder-top">
          <span class="dbx-folder-ico" style="color:${meta.accent};background:${meta.bg};">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>
          </span>
          <div class="dbx-folder-top-right">
            <span class="dbx-folder-badge">${docs.length}</span>
            <button type="button" class="dbx-folder-del-btn" title="Eliminar carpeta" aria-label="Eliminar carpeta ${tag}" onclick="event.stopPropagation(); openDocFolder('${safeTag}', true)">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
            </button>
          </div>
        </div>
        <div class="dbx-folder-name">${tag}</div>
        <div class="dbx-folder-sub">${docs.length} ${docs.length === 1 ? 'archivo' : 'archivos'} · ${latest}</div>
      </div>
    `);
  });

  foldersEl.innerHTML = folderCards.join('');
}

export function renderDocs() {
  renderDocStorageAndFolders();

  const q = (document.getElementById('doc-search')?.value || '').trim().toLowerCase();
  const list = document.getElementById('docs-list');
  if (!list) return;
  const items = DOCS_DATA
    .map((d, idx) => ({ d, idx }))
    .filter(({ d }) => {
      const tag = d.tipo || 'Documento';
      if (activeDocTag && tag !== activeDocTag) return false;
      return !q || d.title.toLowerCase().includes(q) || d.sub.toLowerCase().includes(q) || tag.toLowerCase().includes(q);
    });

  if (!items.length) {
    list.innerHTML = `
      <div class="doc-empty-state">
        <span>No hay documentos que coincidan con el filtro.</span>
        ${(q || activeDocTag) ? '<button type="button" class="btn btn-sm" onclick="clearDocFilters()">Limpiar filtro</button>' : ''}
      </div>`;
    return;
  }

  list.innerHTML = items.map(({ d, idx }) => buildDocRowHtml(d, idx, false)).join('');
}

function renderFolderModalContent() {
  if (!activeModalFolder) return;
  const meta = getFolderMeta(activeModalFolder);
  const icoEl = document.getElementById('df-modal-ico');
  const titleEl = document.getElementById('df-modal-title');
  const countEl = document.getElementById('df-modal-count');
  const listEl = document.getElementById('df-modal-list');
  const confirmSub = document.getElementById('df-delete-confirm-sub');

  if (icoEl) {
    icoEl.style.color = meta.accent;
    icoEl.style.background = meta.bg;
  }
  if (titleEl) titleEl.textContent = activeModalFolder;

  const items = DOCS_DATA
    .map((d, idx) => ({ d, idx }))
    .filter(({ d }) => (d.tipo || 'Documento') === activeModalFolder);

  if (countEl) {
    countEl.textContent = `${items.length} ${items.length === 1 ? 'archivo' : 'archivos'}`;
    countEl.className = `pill ${meta.tone || 'pill-info'}`;
  }
  if (confirmSub) {
    confirmSub.textContent = items.length
      ? `Se eliminarán la carpeta "${activeModalFolder}" y ${items.length} ${items.length === 1 ? 'archivo contenido' : 'archivos contenidos'}.`
      : `Se eliminará la carpeta vacía "${activeModalFolder}".`;
  }

  if (!listEl) return;
  if (!items.length) {
    listEl.innerHTML = `
      <div class="doc-empty-state">
        <span>Esta carpeta aún no tiene documentos.</span>
        <button type="button" class="btn btn-teal btn-sm" onclick="uploadIntoActiveFolder()">Subir primer documento</button>
      </div>`;
    return;
  }
  listEl.innerHTML = items.map(({ d, idx }) => buildDocRowHtml(d, idx, true)).join('');
}

export function openDocFolder(folderName, promptDelete = false) {
  activeModalFolder = folderName;
  const banner = document.getElementById('df-delete-confirm');
  if (banner) banner.classList.toggle('hidden', !promptDelete);
  renderFolderModalContent();
  document.getElementById('modal-doc-folder')?.classList.add('open');
}

export function refreshOpenDocFolderModal() {
  const modal = document.getElementById('modal-doc-folder');
  if (modal && modal.classList.contains('open') && activeModalFolder) {
    renderFolderModalContent();
  }
}

export function uploadIntoActiveFolder() {
  const target = activeModalFolder;
  window.selectPlusAction('doc', target);
}

export function askDeleteFolder() {
  document.getElementById('df-delete-confirm')?.classList.remove('hidden');
}

export function cancelDeleteFolder() {
  document.getElementById('df-delete-confirm')?.classList.add('hidden');
}

export function confirmDeleteFolder() {
  if (!activeModalFolder) return;
  const folderName = activeModalFolder;

  for (let i = DOC_FOLDERS.length - 1; i >= 0; i -= 1) {
    if (DOC_FOLDERS[i].name === folderName) DOC_FOLDERS.splice(i, 1);
  }
  for (let i = DOCS_DATA.length - 1; i >= 0; i -= 1) {
    if ((DOCS_DATA[i].tipo || 'Documento') === folderName) DOCS_DATA.splice(i, 1);
  }
  if (activeDocTag === folderName) {
    activeDocTag = '';
    const btn = document.getElementById('doc-filter-btn');
    const lbl = document.getElementById('doc-filter-label');
    if (btn) btn.classList.remove('active');
    if (lbl) {
      lbl.textContent = '';
      lbl.classList.add('hidden');
    }
  }

  activeModalFolder = '';
  document.getElementById('df-delete-confirm')?.classList.add('hidden');
  window.closeModalById('modal-doc-folder');
  renderDocs();
}

export function deleteDoc(idx, ev) {
  if (ev) ev.stopPropagation();
  if (idx < 0 || idx >= DOCS_DATA.length) return;
  DOCS_DATA.splice(idx, 1);
  renderDocs();
  refreshOpenDocFolderModal();
}

function renderFolderSwatches() {
  const wrap = document.getElementById('cf-color-swatches');
  if (!wrap) return;
  wrap.innerHTML = CREATE_FOLDER_COLORS.map((c, idx) => `
    <button type="button" class="dbx-swatch ${selectedFolderColorIdx === idx ? 'active' : ''}" style="background:${c.accent};" onclick="selectFolderColor(${idx})" aria-label="Color ${idx + 1}"></button>
  `).join('');
}

export function selectFolderColor(idx) {
  selectedFolderColorIdx = idx;
  renderFolderSwatches();
}

export function openCreateFolderModal() {
  selectedFolderColorIdx = 0;
  const err = document.getElementById('cf-error');
  if (err) err.classList.add('hidden');
  const inp = document.getElementById('cf-name');
  if (inp) inp.value = '';
  renderFolderSwatches();
  document.getElementById('modal-create-folder')?.classList.add('open');
  setTimeout(() => inp?.focus(), 60);
}

export function createDocFolder(ev) {
  ev.preventDefault();
  const inp = document.getElementById('cf-name');
  const err = document.getElementById('cf-error');
  const raw = (inp?.value || '').trim();
  if (!raw) return;

  const exists = DOC_FOLDERS.some(f => f.name.toLowerCase() === raw.toLowerCase());
  if (exists) {
    if (err) {
      err.textContent = 'Ya existe una carpeta con ese nombre.';
      err.classList.remove('hidden');
    }
    return;
  }

  const col = CREATE_FOLDER_COLORS[selectedFolderColorIdx] || CREATE_FOLDER_COLORS[0];
  DOC_FOLDERS.push({
    name: raw,
    accent: col.accent,
    bg: col.bg,
    ext: raw.slice(0, 3).toUpperCase(),
    tone: col.tone,
  });

  window.closeModalById('modal-create-folder');
  renderDocs();
}

export function downloadDoc(idx) {
  const d = DOCS_DATA[idx];
  if (!d) return;
  const blob = new Blob([`${d.title}\n${d.doctor || d.sub}\nTipo: ${d.tipo || 'Documento'}\n`], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${d.title.toLowerCase().replace(/\s+/g, '_')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function openDocViewer(idx) {
  const d = DOCS_DATA[idx];
  if (!d) return;
  document.getElementById('doc-viewer-title').textContent = d.title;
  const pill = document.getElementById('doc-viewer-pill');
  pill.className = `pill ${d.tone || 'pill-info'} doc-type-pill`;
  pill.textContent = d.tipo || 'Documento';
  document.getElementById('doc-viewer-sub').textContent = d.doctor || d.sub;
  document.getElementById('doc-viewer-dl-btn').onclick = () => downloadDoc(idx);

  const body = document.getElementById('doc-viewer-body');
  if (d.tipo === 'Laboratorio') {
    body.innerHTML = buildLabSummaryHtml('doc-viewer-panels');
  } else if (d.tipo === 'Fórmula') {
    body.innerHTML = `
      <div class="doc-panel">
        <div style="padding:1rem;">
          <div class="rx-med-row"><div><strong>Atorvastatina 20 mg</strong><div class="rx-lbl">Tableta · Oral</div></div><div><div class="rx-lbl">Frecuencia</div><div class="rx-val">Cada 24 horas</div></div><div><div class="rx-lbl">Duración</div><div class="rx-val">30 días</div></div><div><div class="rx-lbl">Estado</div><div class="rx-val" style="color:var(--ok-text)">Dispensada</div></div></div>
          <div class="rx-med-row"><div><strong>Metformina 850 mg</strong><div class="rx-lbl">Tableta · Oral</div></div><div><div class="rx-lbl">Frecuencia</div><div class="rx-val">Cada 12 horas</div></div><div><div class="rx-lbl">Duración</div><div class="rx-val">90 días</div></div><div><div class="rx-lbl">Estado</div><div class="rx-val" style="color:var(--ok-text)">Dispensada</div></div></div>
        </div>
      </div>`;
  } else {
    body.innerHTML = `
      <div class="med-detail-box">
        <div class="rx-lbl" style="margin-bottom:0.35rem;">Resumen clínico</div>
        <div style="font-size:0.9rem;color:var(--text);line-height:1.55;">
          Registro institucional de solo lectura sincronizado con MedFiles (${d.sub}). Paciente estable, adherencia en seguimiento y controles vigentes sin hallazgos agudos.
        </div>
      </div>`;
  }
  document.getElementById('modal-doc-viewer').classList.add('open');
}
