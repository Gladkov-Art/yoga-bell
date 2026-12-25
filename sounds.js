// WAV — готовые сигналы RhythmCore. Контекст открываем только по жесту пользователя.
let context;
let source;
let request = 0;
const buffers = new Map();
const error = document.querySelector('#sound-error');

function load(name) {
  if (!buffers.has(name)) {
    const url = new URL(`./sounds/${name}.wav`, import.meta.url);
    const decoded = fetch(url).then(response => {
      if (!response.ok) throw new Error(response.status);
      return response.arrayBuffer();
    }).then(bytes => context.decodeAudioData(bytes));
    buffers.set(name, decoded);
    decoded.catch(() => buffers.delete(name));
  }
  return buffers.get(name);
}

export function silence() {
  request++;
  source?.stop();
  source = null;
  error.textContent = '';
}

export async function play(name) {
  silence();
  const id = request;
  try {
    context ??= new AudioContext();
    const ready = context.resume();
    const buffer = load(name);
    if (name === 'click') {
      load('bell');
      load('finish');
    }
    const [, audio] = await Promise.all([ready, buffer]);
    if (id !== request) return;
    if (context.state !== 'running') throw new Error(context.state);
    source = context.createBufferSource();
    source.buffer = audio;
    source.connect(context.destination);
    source.start();
  } catch {
    if (id === request) error.textContent = 'Sound unavailable. Check your browser’s audio settings or follow the visual timer.';
  }
}

const listen = document.querySelector('.listen');
listen.hidden = false;
listen.addEventListener('click', () => play('bell'));
