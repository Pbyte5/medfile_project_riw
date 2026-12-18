/* ==========================================================================
   Core UI helpers — Estado de mensajes, modales, popovers, tema e idioma
   ========================================================================== */

import { state, I18N } from './state.js';

export function setStatus(id, kind, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = 'status-box ' + kind;
  el.textContent = msg;
}

export function closeModalById(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

export function cerrarMenus() {
  document.querySelectorAll('.menu-dropdown.open').forEach((m) => m.classList.remove('open'));
}

export function closePopovers() {
  const pop = document.getElementById('notif-popover');
  if (pop) pop.classList.remove('open');
  const docPop = document.getElementById('doc-filter-popover');
  if (docPop) docPop.classList.remove('open');
  const docBtn = document.getElementById('doc-filter-btn');
  if (docBtn) docBtn.setAttribute('aria-expanded', 'false');
  cerrarMenus();
}

export function toggleNotifs(ev) {
  ev.stopPropagation();
  const pop = document.getElementById('notif-popover');
  if (!pop) return;
  const wasOpen = pop.classList.contains('open');
  closePopovers();
  if (!wasOpen) pop.classList.add('open');
}

export function toggleDark() {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('medfiles_dark', isDark ? '1' : '0');
  const cb = document.getElementById('cfg-dark-toggle');
  if (cb) cb.checked = isDark;
}

export function setLang(newLang) {
  state.lang = newLang;
  const dict = I18N[state.lang];
  document.querySelectorAll('[data-lang-btn]').forEach((b) => {
    b.textContent = state.lang.toUpperCase();
  });
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict && dict[key]) el.textContent = dict[key];
  });
  const esBtn = document.getElementById('cfg-lang-es');
  const enBtn = document.getElementById('cfg-lang-en');
  if (esBtn) esBtn.classList.toggle('active', state.lang === 'es');
  if (enBtn) enBtn.classList.toggle('active', state.lang === 'en');
}

export function toggleLang() {
  setLang(state.lang === 'es' ? 'en' : 'es');
}
