/* ==========================================================================
   Partial Loader — Carga los fragmentos HTML de partials/ en paralelo
   ========================================================================== */

async function fetchPartial(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`No se pudo cargar ${path} (${res.status})`);
  return res.text();
}

async function mountGroup(containerId, paths) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const htmls = await Promise.all(paths.map(fetchPartial));
  container.innerHTML = htmls.join('\n');
}

export async function loadAllPartials() {
  await Promise.all([
    mountGroup('mount-auth', [
      'partials/auth/login.html',
      'partials/auth/splash.html',
    ]),
    mountGroup('mount-sidebar', ['partials/layout/sidebar.html']),
    mountGroup('mount-topbar', ['partials/layout/topbar.html']),
    mountGroup('mount-views', [
      'partials/views/paciente/inicio.html',
      'partials/views/paciente/horario.html',
      'partials/views/paciente/documentos.html',
      'partials/views/paciente/citas.html',
      'partials/views/paciente/tratamientos.html',
      'partials/views/paciente/laboratorios.html',
      'partials/views/paciente/seguimiento.html',
      'partials/views/paciente/perfil.html',
      'partials/views/qf/excepciones.html',
      'partials/views/qf/conciliacion.html',
      'partials/views/qf/fv.html',
      'partials/views/qf/pacientes.html',
      'partials/views/shared/rol-dashboard.html',
      'partials/views/admin/conexiones.html',
      'partials/views/shared/configuracion.html',
    ]),
    mountGroup('mount-chrome', [
      'partials/layout/radial-menu.html',
      'partials/layout/bottom-nav.html',
    ]),
    mountGroup('mount-modals', [
      'partials/modals/fuente.html',
      'partials/modals/med-detail.html',
      'partials/modals/quick-appt.html',
      'partials/modals/quick-symptom.html',
      'partials/modals/quick-doc.html',
      'partials/modals/doc-viewer.html',
      'partials/modals/doc-folder.html',
      'partials/modals/lab-viewer.html',
    ]),
    mountGroup('mount-assistant', ['partials/assistant/lumi.html']),
  ]);
}
