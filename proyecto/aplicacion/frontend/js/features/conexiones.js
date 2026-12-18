/* Vista Conexiones e integraciones multi-origen */
import { state, TIPO_CONEXION_META } from '../core/state.js';
import { integracionService } from '../services/integracion.service.js';
export function switchConnSubtab(tab) {
  const esFuentes = tab === 'fuentes';
  const sF = document.getElementById('subtab-fuentes');
  const sM = document.getElementById('subtab-mapeo');
  if (sF) sF.classList.toggle('active', esFuentes);
  if (sM) sM.classList.toggle('active', !esFuentes);
  document.getElementById('conn-panel-fuentes').classList.toggle('hidden', !esFuentes);
  document.getElementById('conn-panel-mapeo').classList.toggle('hidden', esFuentes);
  const sw = document.getElementById('conn-search-wrap');
  if (sw) sw.classList.toggle('hidden', !esFuentes);
}

export function abrirModal() {
  document.getElementById('modal-fuente').classList.add('open');
}

export function cerrarModal() {
  document.getElementById('modal-fuente').classList.remove('open');
  document.getElementById('status-conexion').className = 'status-box';
}

export function onBackdropClick(ev) {
  if (ev.target.id === 'modal-fuente') cerrarModal();
}

export function toggleMenu(ev, id) {
  ev.stopPropagation();
  const menu = document.getElementById(`menu-fuente-${id}`);
  if (!menu) return;
  const wasOpen = menu.classList.contains('open');
  window.closePopovers();
  if (!wasOpen) menu.classList.add('open');
}

export function toggleOrigen() {
  const tipo = document.getElementById('tipo').value;
  const esSql = tipo === 'mssql' || tipo === 'sqlite';
  document.getElementById('wrap-port').style.display = tipo === 'mssql' ? 'block' : 'none';
  document.getElementById('wrap-db').style.display = tipo === 'mssql' ? 'block' : 'none';
  document.getElementById('wrap-user').style.display = tipo === 'mssql' ? 'block' : 'none';
  document.getElementById('wrap-secret').style.display = (tipo === 'mssql' || tipo === 'api' || tipo === 'fhir') ? 'block' : 'none';
  document.getElementById('wrap-vista').style.display = esSql ? 'block' : 'none';

  const lblHost = document.getElementById('lbl-host');
  const hostInput = document.getElementById('host');
  if (tipo === 'sqlite') {
    lblHost.textContent = 'Archivo SQLite (en proyecto/)';
    hostInput.placeholder = '../simulador/simulador/simulador.db';
  } else if (tipo === 'fhir') {
    lblHost.textContent = 'URL del servidor / Bundle FHIR';
    hostInput.placeholder = 'http://127.0.0.1:8000/simulador/pacientes/123456789/historial';
  } else if (tipo === 'api') {
    lblHost.textContent = 'URL del endpoint REST';
    hostInput.placeholder = 'http://127.0.0.1:8000/dgw/api/disponibilidad';
  } else if (tipo === 'csv') {
    lblHost.textContent = 'Ruta del archivo CSV';
    hostInput.placeholder = 'datos/exportacion.csv';
  } else {
    lblHost.textContent = 'Servidor / Host';
    hostInput.placeholder = '10.10.20.15 o sql.ips.local';
  }
}

export function leerMapeoColumnas() {
  const mapeo = {};
  document.querySelectorAll('#tbody-mapeo-cols input[data-campo]').forEach(inp => {
    mapeo[inp.dataset.campo] = inp.value.trim();
  });
  return mapeo;
}

export function leerMapeoEstados() {
  const mapeo = {};
  document.querySelectorAll('#tbody-mapeo-estados tr').forEach(tr => {
    const origen = tr.querySelector('.est-origen').value.trim();
    const norm = tr.querySelector('.est-norm').value;
    if (origen) mapeo[origen] = norm;
  });
  return mapeo;
}

export function renderTablaFuentes() {
  const tbody = document.getElementById('tbody-fuentes');
  const selectMapeo = document.getElementById('select-fuente-mapeo');
  const filtro = (document.getElementById('search-conexiones')?.value || '').trim().toLowerCase();

  tbody.innerHTML = '';
  selectMapeo.innerHTML = '';

  const lista = state.fuentesCache.filter(f =>
    !filtro ||
    f.nombre.toLowerCase().includes(filtro) ||
    f.tipo.toLowerCase().includes(filtro) ||
    f.dominio.toLowerCase().includes(filtro) ||
    f.entidad_tipo.toLowerCase().includes(filtro)
  );

  if (!lista.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--muted);text-align:center;padding:2rem;">No hay conexiones registradas. Haz clic en "+ Nueva conexión".</td></tr>';
  }

  lista.forEach(f => {
    const tr = document.createElement('tr');
    const meta = TIPO_CONEXION_META[f.tipo] || { label: f.tipo.toUpperCase(), svg: '' };
    const esOk = f.ultimo_estado && f.ultimo_estado.startsWith('OK');
    const esErr = f.ultimo_estado && !esOk;
    const dotClass = esOk ? 'ok' : (esErr ? 'err' : '');
    const dotIcon = esOk
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
      : (esErr
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="4"/></svg>');

    tr.innerHTML = `
      <td>
        <div class="name-cell">
          <span class="status-dot ${dotClass}" title="${f.ultimo_estado || 'Sin probar'}">${dotIcon}</span>
          <span>${f.nombre}</span>
        </div>
      </td>
      <td>
        <div class="endpoint-cell">
          <span class="conn-icon ${f.tipo}">${meta.svg}</span>
          <div>
            <div class="endpoint-title">${f.entidad_tipo}</div>
            <div class="endpoint-sub">${meta.label}</div>
          </div>
        </div>
      </td>
      <td class="muted-cell">Cada ${f.freq} min</td>
      <td class="muted-cell">${f.ultimo_estado || 'Sin probar'}</td>
      <td>
        <label class="switch" title="${f.activa ? 'Desactivar' : 'Activar'}">
          <input type="checkbox" ${f.activa ? 'checked' : ''} onchange="toggleActiva(${f.id}, this.checked)" />
          <span class="slider"></span>
        </label>
      </td>
      <td style="text-align:right;">
        <div class="menu-wrap">
          <button type="button" class="btn-dots" aria-label="Acciones" onclick="toggleMenu(event, ${f.id})">⋮</button>
          <div id="menu-fuente-${f.id}" class="menu-dropdown">
            <button type="button" class="menu-item" onclick="window.cerrarMenus(); probarFuenteDirecta(${f.id})">Probar conexión</button>
            <button type="button" class="menu-item" onclick="window.cerrarMenus(); abrirModalEditar(${f.id})">Editar</button>
            <button type="button" class="menu-item" onclick="window.cerrarMenus(); irAMapeo(${f.id})">Configurar mapeo</button>
            <button type="button" class="menu-item danger" onclick="window.cerrarMenus(); eliminarFuente(${f.id})">Eliminar</button>
          </div>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  state.fuentesCache.forEach(f => {
    const meta = TIPO_CONEXION_META[f.tipo] || { label: f.tipo.toUpperCase() };
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = `${f.nombre} — ${meta.label}`;
    if (f.id === state.selectedId) opt.selected = true;
    selectMapeo.appendChild(opt);
  });
}

export function irAMapeo(id) {
  state.selectedId = id;
  const f = state.fuentesCache.find(x => x.id === id);
  if (f) cargarFuenteEnMapeo(f);
  renderTablaFuentes();
  switchConnSubtab('mapeo');
}

export function cargarFuenteEnMapeo(f) {
  if (!f || !f.mapeo_columnas) return;
  document.querySelectorAll('#tbody-mapeo-cols input[data-campo]').forEach(inp => {
    if (f.mapeo_columnas[inp.dataset.campo] !== undefined) {
      inp.value = f.mapeo_columnas[inp.dataset.campo];
    }
  });
}

export function onCambiarFuenteMapeo() {
  const id = parseInt(document.getElementById('select-fuente-mapeo').value, 10);
  const f = state.fuentesCache.find(x => x.id === id);
  if (!f) return;
  state.selectedId = f.id;
  cargarFuenteEnMapeo(f);
}

export async function toggleActiva(id, activa) {
  const f = state.fuentesCache.find(x => x.id === id);
  if (!f) return;
  try {
    const { ok } = await integracionService.actualizarFuente(id, { ...f, secret: '', activa });
    if (!ok) throw new Error('No se pudo actualizar el estado.');
    f.activa = activa;
  } catch (err) {
    window.setStatus('status-lote', 'err', err.message);
    await cargarFuentes(false);
  }
}

export function abrirModalEditar(id) {
  const f = state.fuentesCache.find(x => x.id === id);
  if (!f) return;
  state.selectedId = f.id;
  document.getElementById('editor-titulo').textContent = `Editar conexión — ${f.nombre}`;
  document.getElementById('nombre').value = f.nombre;
  document.getElementById('centro').value = f.centro || '';
  document.getElementById('entidad_tipo').value = f.entidad_tipo;
  document.getElementById('tipo').value = f.tipo;
  document.getElementById('host').value = f.host;
  document.getElementById('port').value = f.port;
  document.getElementById('db').value = f.db;
  document.getElementById('vista').value = f.vista;
  document.getElementById('user').value = f.user;
  document.getElementById('secret').value = '';
  document.getElementById('freq').value = String(f.freq || 5);
  document.getElementById('campo_inc').value = f.campo_inc || '';
  document.getElementById('hint-secret').textContent = f.has_secret
    ? 'Ya hay un secreto guardado en el servidor (déjalo vacío para conservarlo).'
    : 'Se guarda en el servidor y nunca se muestra al cliente.';
  cargarFuenteEnMapeo(f);
  toggleOrigen();
  abrirModal();
}

export function abrirModalNueva() {
  state.selectedId = null;
  document.getElementById('editor-titulo').textContent = 'Nueva conexión';
  document.getElementById('nombre').value = '';
  document.getElementById('centro').value = '';
  document.getElementById('entidad_tipo').value = 'IPS';
  document.getElementById('tipo').value = 'mssql';
  document.getElementById('host').value = '';
  document.getElementById('port').value = '1433';
  document.getElementById('db').value = '';
  document.getElementById('vista').value = 'dbo.vw_farma_trazabilidad';
  document.getElementById('user').value = '';
  document.getElementById('secret').value = '';
  document.getElementById('freq').value = '5';
  document.getElementById('campo_inc').value = 'fecha_actualizacion';
  document.getElementById('hint-secret').textContent = 'Se guarda en el servidor y nunca se muestra al cliente.';
  toggleOrigen();
  abrirModal();
}

export function aplicarPreset(preset) {
  if (preset === 'sqlite') {
    document.getElementById('tipo').value = 'sqlite';
    document.getElementById('host').value = '../simulador/simulador/simulador.db';
    document.getElementById('vista').value = 'vw_farma_trazabilidad';
    if (!document.getElementById('nombre').value) document.getElementById('nombre').value = 'IPS Sede Norte — Fórmulas';
  } else if (preset === 'fhir') {
    document.getElementById('tipo').value = 'fhir';
    document.getElementById('host').value = 'http://127.0.0.1:8000/simulador/pacientes/123456789/historial';
    document.getElementById('secret').value = 'clave-dev-simulador';
    if (!document.getElementById('nombre').value) document.getElementById('nombre').value = 'EPS Red Central — Historia Clínica';
  } else if (preset === 'mssql') {
    document.getElementById('tipo').value = 'mssql';
    document.getElementById('host').value = 'localhost';
    document.getElementById('port').value = '1433';
    document.getElementById('db').value = 'DGW_Simulador';
    document.getElementById('vista').value = 'api_vistas.vw_integracion_trazabilidad';
    document.getElementById('user').value = 'app_reader';
    document.getElementById('secret').value = 'AppReader#Dev2026';
    if (!document.getElementById('nombre').value) document.getElementById('nombre').value = 'Bodega Central — DGW';
  }
  toggleOrigen();
  window.setStatus('status-conexion', 'ok', `Plantilla ${preset.toUpperCase()} cargada.`);
}

export async function poblarDatosPrueba() {
  const stId = document.getElementById('admin-test-status') ? 'admin-test-status' : 'status-lote';
  window.setStatus(stId, 'warn', 'Generando datos de prueba en el Simulador y creando vista vw_farma_trazabilidad...');
  try {
    const { ok, data } = await integracionService.poblarPrueba();
    if (!ok) throw new Error(data.detail || 'Error poblando datos.');
    window.setStatus(stId, 'ok', `Datos listos en SQLite (citas generadas: ${data.citas_generadas}, filas en vista: ${data.total_filas_vista}).`);
  } catch (err) {
    window.setStatus(stId, 'err', err.message);
  }
}

export async function probarConexion() {
  const btn = document.getElementById('btn-probar');
  btn.disabled = true;
  window.setStatus('status-conexion', 'warn', 'Probando conexión real...');

  const payload = {
    fuente_id: state.selectedId,
    tipo: document.getElementById('tipo').value,
    host: document.getElementById('host').value.trim(),
    port: parseInt(document.getElementById('port').value || '1433', 10),
    db: document.getElementById('db').value.trim(),
    vista: document.getElementById('vista').value.trim(),
    user: document.getElementById('user').value.trim(),
    secret: document.getElementById('secret').value,
    mapeo_columnas: leerMapeoColumnas(),
    mapeo_estados: leerMapeoEstados(),
  };

  try {
    const { ok, data } = await integracionService.probarConexion(payload);
    if (!ok) throw new Error(data.detail || 'Error al probar la conexión.');
    if (data.driver_missing) {
      window.setStatus('status-conexion', 'warn', data.detail);
      await cargarFuentes(false);
      return;
    }
    window.setStatus(
      'status-conexion',
      data.columnas_faltantes.length ? 'warn' : 'ok',
      `Conexión exitosa con ${data.destino} (${data.latencia_ms} ms) · Columnas verificadas: ${data.columnas_verificadas}/${data.columnas_esperadas}.`
    );
    renderPreview(data, document.getElementById('nombre').value.trim() || data.destino);
    await cargarFuentes(false);
  } catch (err) {
    window.setStatus('status-conexion', 'err', err.message);
  } finally {
    btn.disabled = false;
  }
}

export async function probarFuenteDirecta(id) {
  state.selectedId = id;
  const f = state.fuentesCache.find(x => x.id === id);
  window.setStatus('status-lote', 'warn', `Probando "${f ? f.nombre : '#' + id}"...`);
  try {
    const { ok, data } = await integracionService.probarFuente(id);
    if (!ok) throw new Error(data.detail || 'Error probando fuente.');
    if (data.driver_missing) {
      window.setStatus('status-lote', 'warn', data.detail);
    } else {
      window.setStatus(
        'status-lote',
        data.columnas_faltantes.length ? 'warn' : 'ok',
        `${data.nombre}: ${data.destino} (${data.latencia_ms} ms) · Columnas: ${data.columnas_verificadas}/${data.columnas_esperadas} · Filas: ${data.total_filas ?? '—'}.`
      );
      renderPreview(data, data.nombre);
    }
    await cargarFuentes(false);
  } catch (err) {
    window.setStatus('status-lote', 'err', err.message);
    await cargarFuentes(false);
  }
}

export async function probarTodas() {
  const btn = document.getElementById('btn-admin-test-all');
  if (btn) btn.disabled = true;
  if (document.getElementById('admin-test-status')) {
    window.setStatus('admin-test-status', 'warn', 'Probando todas las fuentes activas...');
  }
  window.setStatus('status-lote', 'warn', 'Probando todas las conexiones activas...');
  try {
    const { ok, data } = await integracionService.probarTodas();
    if (!ok) throw new Error(data.detail || 'Error probando lote.');
    const okCount = data.resultados.filter(r => r.ok).length;
    const msg = `Prueba completada: ${okCount}/${data.total} fuentes conectadas correctamente.`;
    const kind = okCount === data.total ? 'ok' : 'warn';
    window.setStatus('status-lote', kind, msg);
    if (document.getElementById('admin-test-status')) {
      window.setStatus('admin-test-status', kind, msg);
    }
    await cargarFuentes(false);
  } catch (err) {
    window.setStatus('status-lote', 'err', err.message);
    if (document.getElementById('admin-test-status')) {
      window.setStatus('admin-test-status', 'err', err.message);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

export function renderPreview(data, titulo) {
  const card = document.getElementById('card-preview');
  document.getElementById('preview-titulo').textContent = `Vista previa — ${titulo}`;
  const usarCrudo = data.columnas_verificadas === 0 && data.muestra_origen && data.muestra_origen.length > 0;
  document.getElementById('preview-meta').textContent = `${data.tipo.toUpperCase()} · ${data.latencia_ms} ms · ${data.muestra_origen.length} fila(s)` + (usarCrudo ? ' (crudas)' : '');
  document.getElementById('preview-cols').textContent = `Columnas detectadas: ${data.columnas_origen.join(', ')}`;

  const thead = document.getElementById('preview-thead');
  const tbody = document.getElementById('preview-tbody');
  thead.innerHTML = '';
  tbody.innerHTML = '';

  if (usarCrudo) {
    const trH = document.createElement('tr');
    data.columnas_origen.forEach(c => {
      const th = document.createElement('th');
      th.textContent = c;
      trH.appendChild(th);
    });
    thead.appendChild(trH);
    data.muestra_origen.forEach(row => {
      const tr = document.createElement('tr');
      data.columnas_origen.forEach(c => {
        const td = document.createElement('td');
        const txt = row[c] === null || row[c] === undefined ? '—' : String(row[c]);
        td.textContent = txt.length > 56 ? txt.slice(0, 53) + '...' : txt;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  } else {
    thead.innerHTML = '<tr><th>codigo_cum</th><th>cant_sol</th><th>cant_desp</th><th>cant_apl</th><th>lote</th><th>vencimiento</th><th>estado_origen → normalizado</th></tr>';
    if (!data.muestra_normalizada.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted);">Origen conectado, sin filas aún. Usa "Poblar SQLite".</td></tr>';
    } else {
      data.muestra_normalizada.forEach(row => {
        const tr = document.createElement('tr');
        [
          row.codigo_cum ?? '—',
          row.cantidad_solicitada ?? '—',
          row.cantidad_despachada ?? '—',
          row.cantidad_aplicada ?? '—',
          row.lote ?? '—',
          row.fecha_vencimiento ?? '—',
          `${row.estado_origen ?? '—'} → ${row.estado_normalizado ?? '—'}`,
        ].forEach(val => {
          const td = document.createElement('td');
          td.textContent = String(val);
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }
  }
  card.classList.remove('hidden');
}

export async function guardarFuente() {
  const nombre = document.getElementById('nombre').value.trim();
  if (!nombre) {
    window.setStatus('status-conexion', 'warn', 'Ingresa un nombre para identificar esta conexión.');
    return;
  }
  const existente = state.selectedId ? state.fuentesCache.find(x => x.id === state.selectedId) : null;
  const payload = {
    nombre,
    centro: document.getElementById('centro').value.trim() || 'Sede Principal',
    entidad_tipo: document.getElementById('entidad_tipo').value,
    dominio: existente ? existente.dominio : 'trazabilidad',
    tipo: document.getElementById('tipo').value,
    host: document.getElementById('host').value.trim(),
    port: parseInt(document.getElementById('port').value || '1433', 10),
    db: document.getElementById('db').value.trim(),
    vista: document.getElementById('vista').value.trim(),
    user: document.getElementById('user').value.trim(),
    secret: document.getElementById('secret').value,
    freq: parseInt(document.getElementById('freq').value, 10),
    campo_inc: document.getElementById('campo_inc').value.trim(),
    activa: existente ? Boolean(existente.activa) : true,
    mapeo_columnas: leerMapeoColumnas(),
    mapeo_estados: leerMapeoEstados(),
  };
  try {
    const { ok, data } = state.selectedId
      ? await integracionService.actualizarFuente(state.selectedId, payload)
      : await integracionService.crearFuente(payload);
    if (!ok) throw new Error(data.detail || 'No se pudo guardar.');
    state.selectedId = data.fuente.id;
    await cargarFuentes(true);
    cerrarModal();
    window.setStatus('status-lote', 'ok', `Conexión "${data.fuente.nombre}" guardada correctamente.`);
  } catch (err) {
    window.setStatus('status-conexion', 'err', err.message);
  }
}

export async function eliminarFuente(id) {
  try {
    const { ok } = await integracionService.eliminarFuente(id);
    if (!ok) throw new Error('No se pudo eliminar la conexión.');
    if (state.selectedId === id) state.selectedId = null;
    await cargarFuentes(true);
  } catch (err) {
    window.setStatus('status-lote', 'err', err.message);
  }
}

export async function guardarMapeo() {
  if (!state.selectedId) {
    window.setStatus('status-mapeo', 'warn', 'Primero crea o selecciona una conexión.');
    return;
  }
  try {
    const { ok, data } = await integracionService.actualizarMapeo(state.selectedId, {
      mapeo_columnas: leerMapeoColumnas(),
      mapeo_estados: leerMapeoEstados(),
    });
    if (!ok) throw new Error(data.detail || 'No se pudo guardar el mapeo.');
    await cargarFuentes(false);
    window.setStatus('status-mapeo', 'ok', 'Mapeo guardado para esta conexión.');
  } catch (err) {
    window.setStatus('status-mapeo', 'err', err.message);
  }
}

export async function cargarFuentes(seleccionarSiFalta = true) {
  try {
    const { ok, data } = await integracionService.listarFuentes();
    if (!ok) return;
    state.fuentesCache = data.fuentes || [];
    if (seleccionarSiFalta && state.fuentesCache.length && (!state.selectedId || !state.fuentesCache.some(f => f.id === state.selectedId))) {
      state.selectedId = state.fuentesCache[0].id;
      cargarFuenteEnMapeo(state.fuentesCache[0]);
    }
    renderTablaFuentes();
  } catch (_) {}
}
