/* Asistente Lumi — Prioridad voz, explicaciones de medicamentos y accesos rápidos */
import { state, HOME_MEDS, RX_DATA, MED_EXPLANATIONS } from '../core/state.js';
export function setVoiceListeningState(active) {
  state.aiListening = active;
  const badge = document.getElementById('ai-voice-badge');
  const heroBtn = document.getElementById('ai-voice-hero-btn');
  const modePill = document.getElementById('ai-mode-voice');
  const modeLbl = document.getElementById('ai-mode-voice-lbl');
  const micBtn = document.getElementById('ai-mic-btn');
  const inp = document.getElementById('ai-input');

  if (badge) badge.classList.toggle('listening', active);
  if (heroBtn) {
    heroBtn.classList.toggle('listening', active);
    const label = active ? 'Escuchando... toca para detener' : 'Toca para hablar con Philly';
    heroBtn.title = label;
    heroBtn.setAttribute('aria-label', label);
  }
  if (modePill) modePill.classList.toggle('listening', active);
  if (modeLbl) modeLbl.textContent = active ? 'Escuchando...' : 'Escuchar';
  if (micBtn) micBtn.classList.toggle('listening', active);
  if (inp) inp.placeholder = active ? 'Escuchando con Google Speech-to-Text...' : 'Habla o escribe tu consulta...';
}

export function toggleAI() {
  const panel = document.getElementById('ai-panel');
  const isOpen = panel.classList.toggle('open');
  if (isOpen) {
    const rig = document.querySelector('#ai-hero .philly-rig');
    if (rig) {
      rig.classList.remove('is-greeting');
      void rig.getBoundingClientRect();
      rig.classList.add('is-greeting');
      clearTimeout(rig._phillyGreetTimer);
      rig._phillyGreetTimer = setTimeout(() => rig.classList.remove('is-greeting'), 1250);
    }
  } else if (state.aiListening) {
    stopVoiceListening();
  }
}

export function focusAIWriter() {
  if (state.aiListening) stopVoiceListening();
  const inp = document.getElementById('ai-input');
  if (inp) inp.focus();
}

export function stopVoiceListening() {
  if (state.aiRecognition) {
    try { state.aiRecognition.stop(); } catch (_) {}
  }
  setVoiceListeningState(false);
}

export function toggleVoiceListening() {
  if (state.aiListening) {
    stopVoiceListening();
    return;
  }
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    appendAIBubble('Philly', 'El reconocimiento de voz de Google requiere Chrome, Edge o un navegador compatible. Puedes escribir tu consulta abajo.');
    return;
  }
  try {
    const rec = new SpeechRec();
    const inp = document.getElementById('ai-input');
    let finalBuffer = '';
    let submitted = false;

    rec.lang = state.lang === 'en' ? 'en-US' : 'es-CO';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const txt = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalBuffer += txt + ' ';
        } else {
          interim += txt;
        }
      }
      const combined = (finalBuffer + interim).trim();
      if (inp) inp.value = combined;
      if (finalBuffer.trim() && !submitted) {
        submitted = true;
        const query = finalBuffer.trim();
        if (inp) inp.value = '';
        setVoiceListeningState(false);
        askAI(query);
      }
    };

    rec.onerror = (err) => {
      setVoiceListeningState(false);
      const code = err?.error || '';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        appendAIBubble('Philly', 'Permiso de micrófono denegado. Habilítalo en tu navegador para hablar con Philly.');
      } else if (code !== 'aborted') {
        appendAIBubble('Philly', 'No pude captar el audio. Verifica tu micrófono o escribe tu consulta.');
      }
    };

    rec.onend = () => {
      setVoiceListeningState(false);
      const pending = (finalBuffer || inp?.value || '').trim();
      if (pending && !submitted) {
        submitted = true;
        if (inp) inp.value = '';
        askAI(pending);
      }
    };

    state.aiRecognition = rec;
    setVoiceListeningState(true);
    rec.start();
  } catch (_) {
    setVoiceListeningState(false);
    appendAIBubble('Philly', 'No se pudo iniciar el reconocimiento de voz.');
  }
}

export function resetAIChat() {
  const msgs = document.getElementById('ai-messages');
  const widget = document.getElementById('ai-quick-widget');
  const hero = document.getElementById('ai-hero');
  if (msgs) msgs.innerHTML = '';
  if (widget) { widget.innerHTML = ''; widget.classList.add('hidden'); }
  if (hero) hero.classList.remove('compact');
}

export function appendAIBubble(sender, text) {
  const msgs = document.getElementById('ai-messages');
  const hero = document.getElementById('ai-hero');
  const body = document.getElementById('ai-body');
  if (hero) hero.classList.add('compact');
  if (!msgs) return;
  const b = document.createElement('div');
  b.className = sender === 'user' ? 'ai-bubble user' : 'ai-bubble';
  b.textContent = text;
  msgs.appendChild(b);
  if (body) body.scrollTop = body.scrollHeight;
}

export function getAllAvailableMeds() {
  const list = [];
  const seen = new Set();
  HOME_MEDS.forEach(m => {
    const label = `${m.nombre}${m.conc ? ` ${m.conc}` : ''}`.trim();
    if (!seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      list.push({
        label,
        frecuencia: m.frecuencia,
        horarios: (m.chips || []).join(' · '),
        origen: 'Tratamiento prescrito',
        tomadaHoy: m.tomadaHoy,
        id: m.id,
      });
    }
  });
  RX_DATA.forEach(rx => {
    rx.meds.forEach(m => {
      if (!seen.has(m.name.toLowerCase())) {
        seen.add(m.name.toLowerCase());
        list.push({
          label: m.name,
          frecuencia: m.freq,
          horarios: m.dur,
          origen: 'Tratamiento prescrito',
          tomadaHoy: false,
          id: null,
        });
      }
    });
  });
  return list;
}

export function explainMedFromLumi(medName, freq, horarios, origen) {
  const widget = document.getElementById('ai-quick-widget');
  if (widget) widget.classList.add('hidden');
  appendAIBubble('user', `Explícame ${medName}`);
  const lower = medName.toLowerCase();
  const key = Object.keys(MED_EXPLANATIONS).find(k => lower.includes(k));
  const base = key
    ? MED_EXPLANATIONS[key]
    : `${medName} forma parte de tu registro (${origen}). Sigue la pauta indicada: ${freq || 'según indicación'}.`;
  appendAIBubble('Lumi', `${base} Pauta registrada: ${horarios || freq}. (Información educativa; no reemplaza la indicación médica.)`);
}

export function confirmDoseFromLumi(medId) {
  const m = HOME_MEDS.find(x => x.id === medId);
  if (!m) return;
  if (!m.tomadaHoy) window.toggleMedTaken(medId);
  const widget = document.getElementById('ai-quick-widget');
  if (widget) widget.classList.add('hidden');
  const rig = document.querySelector('#ai-hero .philly-rig');
  if (rig) {
    rig.classList.remove('is-celebrating');
    void rig.getBoundingClientRect();
    rig.classList.add('is-celebrating');
    clearTimeout(rig._phillyTimer);
    rig._phillyTimer = setTimeout(() => rig.classList.remove('is-celebrating'), 1200);
  }
  appendAIBubble('Lumi', `Listo, registré la toma de ${m.nombre} ${m.conc} en tu historial de Adherencia.`);
}

export function lumiQuickAction(action) {
  const widget = document.getElementById('ai-quick-widget');
  const hero = document.getElementById('ai-hero');
  const body = document.getElementById('ai-body');
  if (hero) hero.classList.add('compact');
  if (!widget) return;

  if (action === 'meds') {
    const meds = getAllAvailableMeds();
    widget.innerHTML = `
      <div class="ai-widget-title">Elige un medicamento para explicártelo:</div>
      <div class="ai-widget-list">
        ${meds.map(m => `
          <button type="button" class="ai-widget-btn" onclick="explainMedFromLumi('${m.label.replace(/'/g, "\\'")}', '${(m.frecuencia || '').replace(/'/g, "\\'")}', '${(m.horarios || '').replace(/'/g, "\\'")}', '${m.origen}')">
            <strong>${m.label}</strong>
            <span>${m.origen}</span>
          </button>
        `).join('')}
      </div>`;
    widget.classList.remove('hidden');
  } else if (action === 'appt') {
    widget.innerHTML = `
      <div class="ai-widget-title">Agendar o revisar citas:</div>
      <div class="ai-widget-list">
        <button type="button" class="ai-widget-btn" onclick="toggleAI(); window.selectPlusAction('appt');">
          <strong>+ Agregar cita manualmente</strong><span>Elaboración propia</span>
        </button>
        <button type="button" class="ai-widget-btn" onclick="toggleAI(); window.navigate('horario'); window.switchHorarioTab('calendario');">
          <strong>Abrir Calendario de citas</strong><span>Vista mensual</span>
        </button>
      </div>`;
    widget.classList.remove('hidden');
  } else if (action === 'symptom') {
    widget.classList.add('hidden');
    toggleAI();
    window.selectPlusAction('symptom');
  } else if (action === 'dose') {
    const pending = HOME_MEDS.filter(m => !m.tomadaHoy);
    if (!pending.length) {
      widget.classList.add('hidden');
      appendAIBubble('Lumi', '¡Todas tus tomas de hoy ya están confirmadas! Puedes revisarlas en Adherencia.');
    } else {
      widget.innerHTML = `
        <div class="ai-widget-title">Toca un medicamento para registrar su toma de hoy:</div>
        <div class="ai-widget-list">
          ${pending.map(m => `
            <button type="button" class="ai-widget-btn" onclick="confirmDoseFromLumi('${m.id}')">
              <strong>${m.nombre} ${m.conc}</strong>
              <span>Confirmar toma</span>
            </button>
          `).join('')}
        </div>`;
      widget.classList.remove('hidden');
    }
  }
  if (body) body.scrollTop = body.scrollHeight;
}

export function askAI(text) {
  appendAIBubble('user', text);
  const rig = document.querySelector('#ai-hero .philly-rig');
  if (rig) {
    rig.classList.remove('is-thinking');
    void rig.getBoundingClientRect();
    rig.classList.add('is-thinking');
    clearTimeout(rig._phillyThinkTimer);
    rig._phillyThinkTimer = setTimeout(() => rig.classList.remove('is-thinking'), 760);
  }

  let reply = 'Puedo explicarte tus medicamentos, ayudarte a agendar citas, registrar síntomas o confirmar tus tomas de hoy.';
  const q = text.toLowerCase();
  if (q.includes('explicar') || q.includes('medicamento') || q.includes('pastilla')) {
    lumiQuickAction('meds');
    return;
  } else if (q.includes('cita') || q.includes('agendar')) {
    lumiQuickAction('appt');
    return;
  } else if (q.includes('síntoma') || q.includes('sintoma')) {
    appendAIBubble('Lumi', 'Abriendo el registro de síntomas para que anotes cómo te sientes.');
    setTimeout(() => { toggleAI(); window.selectPlusAction('symptom'); }, 450);
    return;
  } else if (q.includes('toma') || q.includes('dosis')) {
    lumiQuickAction('dose');
    return;
  } else if (q.includes('resumen')) {
    reply = 'Hoy tienes 3 medicamentos activos (Losartán, Metformina, Vitamina D3), 1 cita de Medicina general a las 10:00 AM y 2 registros recientes.';
  } else if (q.includes('conexi')) {
    const ok = state.fuentesCache.filter(f => f.ultimo_estado && f.ultimo_estado.startsWith('OK')).length;
    reply = `Hay ${state.fuentesCache.length} conexión(es) configuradas (${ok} con última prueba OK).`;
  }

  appendAIBubble('Lumi', reply);
}

export function submitAI(ev) {
  ev.preventDefault();
  const inp = document.getElementById('ai-input');
  const val = inp.value.trim();
  if (!val) return;
  inp.value = '';
  askAI(val);
}
