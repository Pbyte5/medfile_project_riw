/* Auth, login/registro y splash de transición */
import { state, ROLE_CONFIG } from '../core/state.js';
export function setAuthMode(mode) {
  const isStaff = mode === 'staff';
  const isLogin = mode === 'login';
  const isReg = mode === 'register';
  const formStaff = document.getElementById('form-staff');
  if (formStaff) formStaff.classList.toggle('hidden', !isStaff);
  document.getElementById('form-login').classList.toggle('hidden', !isLogin);
  document.getElementById('form-register').classList.toggle('hidden', !isReg);
  document.getElementById('auth-back-btn').classList.toggle('hidden', !isReg);
  document.getElementById('auth-top-spacer').classList.toggle('hidden', isReg);
  const sub = document.getElementById('auth-subtitle');
  if (sub) {
    sub.textContent = isStaff ? 'Acceso institucional' : (isReg ? 'Registro de paciente' : 'Acceso de paciente');
  }
  ['auth-msg-staff', 'auth-msg-login', 'auth-msg-reg'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

export function showAuthMsg(text, target = 'login') {
  const map = { staff: 'auth-msg-staff', reg: 'auth-msg-reg', login: 'auth-msg-login' };
  const el = document.getElementById(map[target] || 'auth-msg-login');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
}

export function enterApp(role = 'paciente') {
  const splash = document.getElementById('splash-overlay');
  const authCard = document.querySelector('.auth-card');
  const logoImg = document.querySelector('.auth-logo-wrap img');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const finishTransition = () => {
    document.getElementById('login-page').classList.add('hidden');
    if (authCard) authCard.classList.remove('leaving');
    if (logoImg) logoImg.style.visibility = '';
    document.getElementById('app-shell').classList.remove('hidden');
    document.getElementById('ai-fab').classList.remove('hidden');
    const bnavEnter = document.getElementById('patient-bottom-nav');
    if (bnavEnter) bnavEnter.classList.toggle('hidden', role !== 'paciente');
    sessionStorage.setItem('medfiles_auth', '1');
    const sel = document.getElementById('role-select');
    if (sel) sel.value = role;
    window.changeRole(role);
    window.cargarFuentes(true);
    setTimeout(() => splash.classList.remove('show'), 400);
  };

  if (reduced || !logoImg) {
    splash.classList.add('show');
    setTimeout(finishTransition, 1100);
    return;
  }

  const splashHeart = splash.querySelector('.splash-heart');
  const rect = logoImg.getBoundingClientRect();
  const destRect = splashHeart ? splashHeart.getBoundingClientRect() : null;

  const clone = document.createElement('div');
  clone.className = 'fly-logo-clone';
  clone.style.top = `${rect.top}px`;
  clone.style.left = `${rect.left}px`;
  clone.style.width = `${rect.width}px`;
  clone.style.height = `${rect.height}px`;
  clone.innerHTML = `<img src="${logoImg.getAttribute('src')}" alt="MedFiles" />`;
  document.body.appendChild(clone);

  logoImg.style.visibility = 'hidden';
  if (splashHeart) splashHeart.style.visibility = 'hidden';
  if (authCard) authCard.classList.add('leaving');

  const targetSize = destRect ? destRect.width : 205;
  const targetTop = destRect ? destRect.top : Math.round((window.innerHeight - targetSize) / 2 - 36);
  const targetLeft = destRect ? destRect.left : Math.round((window.innerWidth - targetSize) / 2);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      clone.style.top = `${targetTop}px`;
      clone.style.left = `${targetLeft}px`;
      clone.style.width = `${targetSize}px`;
      clone.style.height = `${targetSize}px`;
    });
  });

  setTimeout(() => {
    if (splashHeart) splashHeart.style.visibility = 'visible';
    clone.remove();
    splash.classList.add('show');
    setTimeout(finishTransition, 1550);
  }, 960);
}

export function handleStaffLogin(ev) {
  ev.preventDefault();
  const user = (document.getElementById('staff-user').value || '').trim();
  const pass = (document.getElementById('staff-pass').value || '').trim();
  const role = document.getElementById('staff-role').value || 'admin';
  if (!user || !pass) {
    showAuthMsg('Ingresa tu usuario y contraseña.', 'staff');
    return;
  }
  enterApp(role);
}

export function handleLogin(ev) {
  ev.preventDefault();
  const cedula = (document.getElementById('login-cedula').value || '').trim();
  const pin = (document.getElementById('login-pin').value || '').trim();
  if (!/^\d{5,}$/.test(cedula)) {
    showAuthMsg('Ingresa un número de cédula válido (solo dígitos).', 'login');
    return;
  }
  if (!/^\d{4,6}$/.test(pin)) {
    showAuthMsg('El PIN debe tener entre 4 y 6 dígitos.', 'login');
    return;
  }
  sessionStorage.setItem('medfiles_cedula', cedula);
  enterApp('paciente');
}

export function handleRegister(ev) {
  ev.preventDefault();
  const nombre = (document.getElementById('reg-nombre').value || '').trim();
  const cedula = (document.getElementById('reg-cedula').value || '').trim();
  const pin = (document.getElementById('reg-pin').value || '').trim();
  const pin2 = (document.getElementById('reg-pin2').value || '').trim();
  if (!nombre) {
    showAuthMsg('Ingresa tu nombre completo.', 'reg');
    return;
  }
  if (!/^\d{5,}$/.test(cedula)) {
    showAuthMsg('Ingresa un número de cédula válido (solo dígitos).', 'reg');
    return;
  }
  if (!/^\d{4,6}$/.test(pin)) {
    showAuthMsg('El PIN debe tener entre 4 y 6 dígitos.', 'reg');
    return;
  }
  if (pin !== pin2) {
    showAuthMsg('Los PIN no coinciden.', 'reg');
    return;
  }
  ROLE_CONFIG.paciente.name = nombre;
  sessionStorage.setItem('medfiles_cedula', cedula);
  const firstName = nombre.split(' ')[0];
  I18N.es.greeting = `Buenos días, ${firstName}`;
  I18N.en.greeting = `Good morning, ${firstName}`;
  const greetEl = document.querySelector('[data-i18n="greeting"]');
  if (greetEl) greetEl.textContent = I18N[state.lang].greeting;
  enterApp();
}

export function handleLogout() {
  sessionStorage.removeItem('medfiles_auth');
  document.getElementById('ai-panel').classList.remove('open');
  document.getElementById('ai-fab').classList.add('hidden');
  const bnavOut = document.getElementById('patient-bottom-nav');
  if (bnavOut) bnavOut.classList.add('hidden');
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-page').classList.remove('hidden');
  setAuthMode(window.innerWidth <= 768 ? 'login' : 'staff');
}
