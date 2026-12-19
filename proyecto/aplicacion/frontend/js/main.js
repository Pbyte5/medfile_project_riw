/* ==========================================================================
   MedFiles Frontend — Entry Point (ES Modules + HTML Partials)
   ========================================================================== */

import { loadAllPartials } from './core/partial-loader.js';
import { state } from './core/state.js';
import * as ui from './core/ui.js';
import * as labSummary from './components/lab-summary.js';
import * as auth from './features/auth.js';
import * as navigation from './features/navigation.js';
import * as qf from './features/qf.js';
import * as inicio from './features/inicio.js';
import * as horario from './features/horario.js';
import * as quickActions from './features/quick-actions.js';
import * as documentos from './features/documentos.js';
import * as clinico from './features/clinico.js';
import * as lumi from './features/lumi.js';
import * as conexiones from './features/conexiones.js';

function exposeGlobals() {
  Object.assign(
    window,
    ui,
    labSummary,
    auth,
    navigation,
    qf,
    inicio,
    horario,
    quickActions,
    documentos,
    clinico,
    lumi,
    conexiones
  );
}

async function boot() {
  await loadAllPartials();
  exposeGlobals();

  if (localStorage.getItem('medfiles_dark') === '1') {
    document.body.classList.add('dark');
    const cb = document.getElementById('cfg-dark-toggle');
    if (cb) cb.checked = true;
  }

  inicio.renderHomeMeds();
  horario.renderHorario();
  documentos.renderDocs();
  clinico.renderCitas();
  clinico.renderTratamientos();
  clinico.renderLabs();
  clinico.renderAdherencia();
  clinico.renderSeguimientoSintomas();
  clinico.renderPerfil();
  qf.renderQF();
  navigation.renderSidebar();
  navigation.setActiveSidebar('inicio');
  auth.setAuthMode(window.innerWidth <= 768 ? 'login' : 'staff');

  document.addEventListener('click', (e) => {
    ui.closePopovers();
    const segView = document.getElementById('view-seguimiento');
    const adhPanel = document.getElementById('stab-panel-adherencia');
    if (segView && segView.classList.contains('active') && adhPanel && !adhPanel.classList.contains('hidden')) {
      if (!e.target || !e.target.isConnected) return;
      const insideInteractive = e.target.closest(
        '.adh-ring-stage, #adh-philly-collapse, #adh-treatments-collapse, .seg-tabs-bar, .modal-backdrop'
      );
      if (!insideInteractive) {
        clinico.collapseSeguimientoDashboard();
      }
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      ui.closePopovers();
      navigation.closeSidebar();
      quickActions.closePlusMenu();
      conexiones.cerrarModal();
      inicio.cerrarModalMed();
      ui.closeModalById('modal-quick-reminder');
      ui.closeModalById('modal-quick-symptom');
      ui.closeModalById('modal-quick-doc');
      ui.closeModalById('modal-doc-viewer');
      ui.closeModalById('modal-doc-folder');
      ui.closeModalById('modal-create-folder');
      ui.closeModalById('modal-lab-viewer');
    }
  });

  window.addEventListener('resize', () => {
    horario.updateHorarioIndicator();
    if (window.innerWidth <= 768 && state.currentRole !== 'paciente') {
      const sel = document.getElementById('role-select');
      if (sel) sel.value = 'paciente';
      navigation.changeRole('paciente');
    }
  });

  if (sessionStorage.getItem('medfiles_auth') === '1') {
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('ai-fab').classList.remove('hidden');
    const bnav = document.getElementById('patient-bottom-nav');
    if (bnav) bnav.classList.toggle('hidden', state.currentRole !== 'paciente');
    if (window.innerWidth <= 768) {
      const sel = document.getElementById('role-select');
      if (sel) sel.value = 'paciente';
      navigation.changeRole('paciente');
    }
    conexiones.cargarFuentes(true);
  }
}

boot().catch((err) => {
  console.error('Error iniciando MedFiles:', err);
});
