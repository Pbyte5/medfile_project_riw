/* ==========================================================================
   Servicio HTTP para /integracion/api/*
   ========================================================================== */

async function requestJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export const integracionService = {
  listarFuentes: () => requestJson('/integracion/api/fuentes'),
  crearFuente: (payload) =>
    requestJson('/integracion/api/fuentes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  actualizarFuente: (id, payload) =>
    requestJson(`/integracion/api/fuentes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  actualizarMapeo: (id, mapeo) =>
    requestJson(`/integracion/api/fuentes/${id}/mapeo`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapeo),
    }),
  eliminarFuente: (id) =>
    requestJson(`/integracion/api/fuentes/${id}`, { method: 'DELETE' }),
  poblarPrueba: (documento = '123456789', cantidad = 4) =>
    requestJson(`/integracion/api/poblar-prueba?documento=${encodeURIComponent(documento)}&cantidad=${cantidad}`, {
      method: 'POST',
    }),
  probarConexion: (payload) =>
    requestJson('/integracion/api/probar-conexion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  probarFuente: (id) =>
    requestJson(`/integracion/api/fuentes/${id}/probar`, { method: 'POST' }),
  probarTodas: () =>
    requestJson('/integracion/api/probar-todas', { method: 'POST' }),
};
