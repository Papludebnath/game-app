export function getWifiSignalQuality(level) {
  if (!Number.isFinite(level)) {
    return 'Unknown';
  }
  if (level >= -60) {
    return 'Strong';
  }
  if (level >= -75) {
    return 'Fair';
  }
  return 'Weak';
}

export function getWifiSignalPercent(level) {
  if (!Number.isFinite(level)) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round((level + 100) * 2)));
}
