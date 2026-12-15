import { initTribeChrome } from './tribe-shell.js?v=20261215m';

export const $ = s => document.querySelector(s);
export const fmt = n => Number(n || 0).toLocaleString('en-IN');
export const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function api(path, data) {
  const response = await fetch(path, data === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The pipeline is unavailable. Please try again.');
  return result;
}
let toastTimer;
export function toast(message) {
  const element = $('#toast');
  if (!element) return;
  element.textContent = message; element.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('visible'), 6000);
}

let shellInitialized = false;
let healthPromise = null;

export async function setupShell() {
  if (!shellInitialized) {
    shellInitialized = true;
    initTribeChrome();
  }
  if (!healthPromise) {
    healthPromise = refreshHealth();
  }
  return healthPromise;
}

export async function refreshHealth() {
  const targets = document.querySelectorAll('#runtime-status, [data-runtime-status]');
  try {
    const health = await api('/api/health');
    const recent = health.workers.filter(w => Date.now() - new Date(w.updated_at).getTime() < 15000);
    const ready = health.mode === 'local' || ['publisher','consumer'].every(name=>recent.some(w=>w.name===name && w.status==='running'));
    const text = health.mode === 'local' ? 'Local processor · SQLite' : ready ? 'Kafka pipeline · workers active' : 'Kafka configured · workers pending';
    targets.forEach(el => { el.textContent = text; });
    return {...health, ready};
  } catch(error) {
    targets.forEach(el => { el.textContent = 'Pipeline unavailable'; });
    toast(error.message);
    return {mode:'offline',ready:false};
  }
}

export async function loadSample(button) {
  const textTarget = button.querySelector('.cta-label') || button;
  const label = textTarget.textContent;
  button.disabled = true; textTarget.textContent = 'Adding sample visitors…';
  try {
    const result = await api('/api/simulate',{});
    toast(result.created ? '60 synthetic visitors queued. Watch them move through the pipeline.' : 'Your sample audience is already loaded.');
    window.dispatchEvent(new Event('behaviorlab:updated'));
    return result;
  }
  catch(error){ toast(error.message); throw error; }
  finally { button.disabled = false; textTarget.textContent = label; }
}

const sourceListeners = new Set();
let sourceBound = false;

export function sourceControl(onChange) {
  sourceListeners.add(onChange);
  if (sourceBound) return;
  sourceBound = true;
  document.querySelectorAll('[data-source]').forEach(button => button.addEventListener('click', () => {
    const value = button.dataset.source;
    document.querySelectorAll('[data-source]').forEach(b => {
      const active = b.dataset.source === value;
      b.classList.toggle('selected', active);
      b.setAttribute('aria-pressed', String(active));
    });
    sourceListeners.forEach(fn => fn(value));
  }));
}
