export const DARK_MATTER_PARTICLES = [
  { id: 0, x: -72, y: -48, size: 4 },
  { id: 1, x: -42, y: -89, size: 3 },
  { id: 2, x: 18, y: -96, size: 5 },
  { id: 3, x: 78, y: -53, size: 4 },
  { id: 4, x: 96, y: 12, size: 3 },
  { id: 5, x: 55, y: 68, size: 5 },
  { id: 6, x: -8, y: 101, size: 4 },
  { id: 7, x: -84, y: 58, size: 3 },
  { id: 8, x: -44, y: -12, size: 4 },
  { id: 9, x: 22, y: -38, size: 3 },
  { id: 10, x: 46, y: 26, size: 5 },
  { id: 11, x: -17, y: 50, size: 3 },
  { id: 12, x: -96, y: -4, size: 4 },
  { id: 13, x: 5, y: 78, size: 3 },
];

const GRAVITY_RADIUS = 96;
export const DARK_MATTER_CAPTURE_RADIUS = 30;
export const AXION_GAS_PER_COLLISION = 0.5;
export const AXION_GAS_PER_COOL_MINUTE = 0.5;

export function generateAxionGas(currentGas, collisionCount) {
  return Number((currentGas + collisionCount * AXION_GAS_PER_COLLISION).toFixed(2));
}

export function hasCoolingCharge(currentGas) {
  return Number.isFinite(currentGas) && currentGas >= AXION_GAS_PER_COOL_MINUTE;
}

export function consumeAxionGas(currentGas, elapsedMs) {
  const remainingGas = Math.max(
    0,
    currentGas - (elapsedMs * AXION_GAS_PER_COOL_MINUTE) / 60000,
  );
  return remainingGas < 0.005 ? 0 : remainingGas;
}

export function getDarkMatterPosition(particle, blackHolePosition) {
  const dx = blackHolePosition.x - particle.x;
  const dy = blackHolePosition.y - particle.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const pull = Math.max(0, Math.min(0.78, (GRAVITY_RADIUS - distance) / GRAVITY_RADIUS));
  const swirl = pull * 0.34;
  const x = particle.x + dx * pull - dy * swirl;
  const y = particle.y + dy * pull + dx * swirl;

  return {
    x,
    y,
    pull,
    distanceToBlackHole: Math.sqrt(
      (blackHolePosition.x - x) ** 2 + (blackHolePosition.y - y) ** 2,
    ),
  };
}

export function resolveDarkMatterCollisions(particles, blackHolePosition) {
  const collidedIds = new Set(
    particles
      .filter(
        (particle) =>
          getDarkMatterPosition(particle, blackHolePosition).distanceToBlackHole <=
          DARK_MATTER_CAPTURE_RADIUS,
      )
      .map((particle) => particle.id),
  );
  const collisionCount = collidedIds.size;

  if (collisionCount === 0) {
    return { particles, collisionCount };
  }

  const uncollidedParticles = particles.filter((particle) => !collidedIds.has(particle.id));
  const additionallyRemovedIds = new Set(
    uncollidedParticles.slice(0, collisionCount).map((particle) => particle.id),
  );

  return {
    particles: particles.filter(
      (particle) =>
        !collidedIds.has(particle.id) && !additionallyRemovedIds.has(particle.id),
    ),
    collisionCount,
  };
}
