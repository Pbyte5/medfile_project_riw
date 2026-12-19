/* Navegación, sidebar dinámico y selector de rol */
import { state, SIDEBAR_MENUS, ROLE_CONFIG, QF_EXCEPCIONES } from '../core/state.js';
export function toggleSidebar(ev) {
  if (ev) ev.stopPropagation();
  document.getElementById('app-sidebar').classList.toggle('open');
  document.getElementById('sidebar-backdrop').classList.toggle('open');
}

export function closeSidebar() {
  document.getElementById('app-sidebar').classList.remove('open');
  document.getElementById('sidebar-backdrop').classList.remove('open');
}

export function renderSidebar() {
  const nav = document.getElementById('sidebar-nav-main');
  if (!nav) return;
  const items = SIDEBAR_MENUS[state.currentRole] || SIDEBAR_MENUS.paciente;
  nav.innerHTML = items.map(item => {
    const count = item.badge ? item.badge() : 0;
    const badgeHtml = count > 0 ? `<span class="nav-badge">${count}</span>` : '';
    const onClick = item.subtab
      ? `navigate('${item.target || item.view}', '${item.subtab}')`
      : `navigate('${item.view}')`;
    return `
      <button type="button" class="nav-link" data-nav-id="${item.view}" onclick="${onClick}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${item.svg}</svg>
        <span>${item.label}</span>
        ${badgeHtml}
      </button>`;
  }).join('');
}

export function setActiveSidebar(navId) {
  document.querySelectorAll('#sidebar-nav-main .nav-link, .sidebar > .nav-link').forEach(b => {
    b.classList.toggle('active', b.dataset.navId === navId);
  });
}

const VIEW_PHILLY_MOOD = {
  inicio: 'relaxed',
  citas: 'schedule',
  horario: 'schedule',
  tratamientos: 'care',
  laboratorios: 'curious',
  documentos: 'reading',
  seguimiento: 'cheer',
  perfil: 'chill',
  configuracion: 'chill',
};

export function setPhillyMood(mood, scopeSelector = '#ai-fab .philly-rig, #ai-hero .philly-rig') {
  const next = mood || 'relaxed';
  document.querySelectorAll(scopeSelector).forEach((rig) => {
    rig.dataset.phillyMood = next;
  });
}

export function navigate(view, subtab) {
  if (view === 'adherencia') {
    view = 'seguimiento';
    subtab = subtab || 'adherencia';
  }
  if (view === 'conexiones' && state.currentRole !== 'admin') {
    view = state.currentRole === 'paciente' ? 'inicio' : (state.currentRole === 'qf' ? 'qf-excepciones' : 'rol-dashboard');
  }
  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(`view-${view}`);
  if (target) target.classList.add('active');

  if (view === 'conexiones') {
    window.switchConnSubtab(subtab || 'fuentes');
    setActiveSidebar('conexiones');
    window.cargarFuentes(true);
  } else {
    setActiveSidebar(view);
  }

  const bnav = document.getElementById('patient-bottom-nav');
  if (bnav) {
    bnav.classList.toggle('hidden', state.currentRole !== 'paciente');
    bnav.querySelectorAll('.pt-bnav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.bnav === view);
    });
  }
  const profileBtn = document.getElementById('topbar-profile-btn');
  if (profileBtn) {
    profileBtn.classList.toggle('hidden', state.currentRole !== 'paciente');
  }

  const topTitle = document.getElementById('topbar-center-title');
  if (topTitle) {
    const strong = topTitle.querySelector('strong');
    const viewTitles = {
      inicio: 'Inicio',
      horario: 'Horario / Calendario',
    };
    const h1 = target ? target.querySelector('.page-head h1') : null;
    const titleText = viewTitles[view] || (h1 ? h1.textContent.trim() : '');
    if (strong) strong.textContent = titleText;
    topTitle.classList.toggle('hidden', !titleText);
  }

  if (view.startsWith('qf-')) window.renderQF();
  if (view === 'horario') window.renderHorario();
  if (view === 'perfil' && window.renderPerfil) window.renderPerfil();
  if (view === 'seguimiento') {
    if (subtab) {
      if (window.switchSeguimientoTab) window.switchSeguimientoTab(subtab);
    } else {
      if (window.collapseSeguimientoDashboard) {
        window.collapseSeguimientoDashboard(true);
      }
      if (window.playSeguimientoChartIntro) {
        window.playSeguimientoChartIntro();
      }
    }
    if (window.renderSeguimientoSintomas) window.renderSeguimientoSintomas();
  }
  let mood = VIEW_PHILLY_MOOD[view] || 'relaxed';
  if (view === 'seguimiento') {
    mood = subtab === 'sintomas' ? 'empathy' : (subtab === 'historial' ? 'reading' : 'cheer');
  } else if (view === 'inicio' && document.querySelector('#home-meds-list .pt-med-card.done')) {
    mood = 'victory';
  }
  setPhillyMood(mood);
  closeSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function changeRole(role) {
  state.currentRole = role;
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.paciente;
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('cfg-user-name', cfg.name);
  setTxt('cfg-user-role', cfg.role);
  setTxt('cfg-avatar', cfg.avatar);

  renderSidebar();

  if (role === 'paciente') {
    navigate('inicio');
    return;
  }
  if (role === 'qf') {
    navigate('qf-excepciones');
    return;
  }

  const rolEyebrow = document.getElementById('rol-eyebrow');
  if (rolEyebrow) rolEyebrow.textContent = cfg.eyebrow;
  document.getElementById('rol-title').textContent = cfg.title;
  document.getElementById('rol-sub').textContent = cfg.sub;
  document.getElementById('rol-kpi1-lbl').textContent = cfg.k1Lbl;
  document.getElementById('rol-kpi1-val').textContent = cfg.k1Val;
  document.getElementById('rol-kpi1-bar').style.width = cfg.k1Bar;
  document.getElementById('rol-kpi2-lbl').textContent = cfg.k2Lbl;
  document.getElementById('rol-kpi2-val').textContent = cfg.k2Val;
  document.getElementById('rol-kpi2-bar').style.width = cfg.k2Bar;
  const adminBtn = document.getElementById('rol-admin-conn-btn');
  if (adminBtn) adminBtn.classList.toggle('hidden', role !== 'admin');
  navigate('rol-dashboard');
}
