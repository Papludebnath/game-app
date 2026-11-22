export function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function normalizeAngle(angle) {
  const normalized = angle % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

export function getOrbitPoint({ angle, radius, centerX, centerY }) {
  const radians = (normalizeAngle(angle) - 90) * (Math.PI / 180);
  return {
    x: centerX + Math.cos(radians) * radius,
    y: centerY + Math.sin(radians) * radius,
  };
}

export function toBinaryScore(value) {
  return Math.floor(Math.max(0, value)).toString(2);
}

export function getEnergyLabel(energy) {
  if (energy >= 0.8) {
    return 'high';
  }
  if (energy >= 0.45) {
    return 'steady';
  }
  return 'low';
}
