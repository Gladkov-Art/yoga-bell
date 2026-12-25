export const presets = {stretch: [30, 5], yin: [180, 10], yin5: [300, 10]};

export function readPlan(params) {
  const name = params.get('preset');
  const count = params.get('sets');
  return {
    preset: Object.hasOwn(presets, name) ? name : 'stretch',
    sets: /^[1-9]\d?$/.test(count) ? Number(count) : 0
  };
}

export function totalSeconds({preset, sets}) {
  if (!sets) return null;
  const [hold, rest] = presets[preset];
  return hold * sets + rest * (sets - 1);
}
