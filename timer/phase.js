// Длительности настроек в секундах, метки часов и остаток в миллисекундах.
// Вычисляем текущую фазу сразу, даже если браузер пропустил несколько циклов.
export function phaseAt({hold, rest, sets}, elapsed) {
  const cycle = (hold + rest) * 1000;
  const index = Math.floor(elapsed / cycle);
  const position = elapsed % cycle;
  const switching = position >= hold * 1000;
  if (sets && elapsed >= sets * cycle - rest * 1000) {
    return {name: 'Complete', set: sets, remaining: 0, fraction: 0, signal: 'finish'};
  }
  const remaining = (switching ? cycle : hold * 1000) - position;
  return {
    name: switching ? 'Switch' : 'Hold',
    set: index + 1,
    remaining,
    fraction: remaining / ((switching ? rest : hold) * 1000),
    signal: switching ? 'bell' : 'click'
  };
}
