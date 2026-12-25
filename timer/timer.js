import {play, silence} from '../sounds.js';
import {phaseAt} from './phase.js';

const byId = id => document.getElementById(id);
const form = byId('timer');
const settings = form.querySelector('fieldset');
const action = byId('action');
const reset = byId('reset');
const audio = byId('audio');
const hold = byId('hold');
const rest = byId('rest');
const sets = byId('sets');
const presets = {stretch: [30, 5], yin: [180, 10]};
let state = 'ready';
let config;
let startedAt;
let pausedAt;
let previous;
let interval;
let wakeLock;

// Пока вкладка видима, просим браузер оставить экран включённым.
// Системный режим экономии энергии может отклонить запрос.
async function keepAwake() {
  if (!navigator.wakeLock || document.hidden || wakeLock && !wakeLock.released) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (state !== 'running' || document.hidden || wakeLock && !wakeLock.released) {
      await lock.release();
    } else {
      wakeLock = lock;
    }
  } catch {
    // Без блокировки сна таймер продолжает работать в видимой вкладке.
  }
}

function format(ms) {
  const seconds = Math.ceil(ms / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function update(id, text) {
  const node = byId(id);
  if (node.textContent !== text) node.textContent = text;
}

function render(phase) {
  const {name, set, remaining, fraction} = phase;
  const label = state === 'paused' ? 'Paused · ' + name : state === 'ready' ? 'Ready' : name;
  const count = config.sets ? `Set ${set} of ${config.sets}` : `Set ${set} · Repeat`;
  form.dataset.phase = state === 'paused' ? 'Paused' : name;
  update('phase', label);
  update('time', format(remaining));
  update('count', count);
  update('announcement', label + '. ' + count);
  byId('progress').style.strokeDashoffset = 1 - fraction;
}

function changeState(next) {
  clearInterval(interval);
  state = next;
  settings.disabled = next === 'running' || next === 'paused';
  reset.disabled = next === 'ready';
  update('action', {ready: 'Start', running: 'Pause', paused: 'Resume', done: 'Start again'}[next]);
  update('hint', settings.disabled ? 'Reset to change your settings.' : 'One hold counts as one set.');
  if (state === 'running') {
    interval = setInterval(tick, 50);
    keepAwake();
  } else if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

function preview() {
  if (settings.disabled) return;
  changeState('ready');
  config = {hold: hold.valueAsNumber, rest: rest.valueAsNumber, sets: Number(sets.value)};
  for (const [id, [h, r]] of Object.entries(presets)) {
    byId(id).setAttribute('aria-pressed', config.hold === h && config.rest === r);
  }
  for (const input of [hold, rest]) {
    input.previousElementSibling.disabled = input.valueAsNumber <= Number(input.min);
    input.nextElementSibling.disabled = input.valueAsNumber >= Number(input.max);
  }
  if (hold.validity.valid && rest.validity.valid) {
    render(phaseAt(config, 0));
  } else {
    update('time', '–:––');
    update('hint', 'Hold: 5–600 seconds in steps of 5. Switch: 0–30 seconds.');
  }
}

function tick(now = Date.now()) {
  if (state !== 'running') return;
  const phase = phaseAt(config, Math.max(0, now - startedAt));
  if (phase.name === 'Complete') changeState('done');
  if (phase.name !== previous?.name || phase.set !== previous?.set) {
    if (audio.checked) play(phase.signal);
    previous = phase;
  }
  render(phase);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const now = Date.now();
  if (state === 'running') {
    tick(now);
    if (state === 'done') return;
    pausedAt = now;
    changeState('paused');
    silence();
    render(phaseAt(config, Math.max(0, now - startedAt)));
    return;
  }
  if (state === 'paused') {
    startedAt += now - pausedAt;
  } else {
    previous = null;
    startedAt = now;
    document.dispatchEvent(new Event('timer-started'));
  }
  changeState('running');
  tick(now);
  form.querySelector('.clock').scrollIntoView({block: 'nearest'});
});

form.addEventListener('reset', event => {
  event.preventDefault();
  silence();
  settings.disabled = false;
  preview();
  action.focus({preventScroll: true});
});
settings.addEventListener('input', preview);
for (const button of settings.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => {
    const input = button.parentElement.querySelector('input');
    input.stepUp(Number(button.dataset.step));
    preview();
  });
}

function applyPreset(id) {
  [hold.value, rest.value] = presets[id];
  preview();
}
for (const id of Object.keys(presets)) {
  byId(id).addEventListener('click', () => applyPreset(id));
}
audio.addEventListener('change', () => {
  if (audio.checked) play('bell');
  else silence();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    tick();
    if (state === 'running') keepAwake();
  }
});
for (let n = 1; n <= 99; n++) sets.add(new Option(String(n), String(n)));
const params = new URLSearchParams(location.search);
if (params.get('sets') === '2') sets.value = '2';
applyPreset(params.get('preset') === 'yin' ? 'yin' : 'stretch');
action.disabled = false;
