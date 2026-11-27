// Generate 312 small particles (atoms) distributed in concentric rings inside the black circle
export const DARK_MATTER_PARTICLES = (() => {
  const particles = [];
  const total = 312;
  const rings = 13; // number of concentric rings
  const maxRadius = 70; // keep inside the black circle (player is 56px, orbit is larger)
  let id = 0;
  for (let r = 1; r <= rings; r++) {
    const ringRadius = (r / rings) * maxRadius;
    const count = Math.round((2 * Math.PI * ringRadius) / 10) || 1; // more on outer rings
    for (let i = 0; i < count && id < total; i++) {
      const angle = (2 * Math.PI * i) / count;
      const x = Math.round(Math.cos(angle) * ringRadius);
      const y = Math.round(Math.sin(angle) * ringRadius);
      const size = 3 + ((r % 3) === 0 ? 1 : 0); // mostly small, some slightly bigger
      particles.push({ id, x, y, size });
      id++;
    }
  }
  // If not enough, fill center
  while (particles.length < total) {
    particles.push({ id: particles.length, x: 0, y: 0, size: 3 });
  }
  return particles;
})();

const GRAVITY_RADIUS = 96;
export const DARK_MATTER_CAPTURE_RADIUS = 30;
export const XENON_PER_COLLISION = 0.5;
export const XENON_PER_COOL_MINUTE = 0.5;

export const DARK_MATERIAL_ELEMENTS = [
  ['Xenon', 'Xe', 'cooling'],
  ['Radon', 'Rn', 'cooling'],
  ['Argon', 'Ar', 'cooling'],
  ['Helium', 'He', 'cooling'],
  ['Neon', 'Ne', 'cooling'],
  ['Krypton', 'Kr', 'cooling'],
  ['Oganesson', 'Og', 'cooling'],
  ['Oxygen', 'O', 'energy'],
  ['Carbon', 'C', 'stability'],
  ['Hydrogen', 'H', 'boost'],
  ['Nitrogen', 'N', 'boost'],
  ['Lithium', 'Li', 'battery'],
  ['Boron', 'B', 'stability'],
  ['Sodium', 'Na', 'energy'],
  ['Yttrium', 'Y', 'boost'],
  ['Strontium', 'Sr', 'charge'],
  ['Barium', 'Ba', 'battery'],
  ['Silicon', 'Si', 'stability'],
  ['Phosphorus', 'P', 'boost'],
  ['Chlorine', 'Cl', 'charge'],
  ['Calcium', 'Ca', 'stability'],
  ['Titanium', 'Ti', 'shield'],
  ['Vanadium', 'V', 'shield'],
  ['Chromium', 'Cr', 'shield'],
  ['Copper', 'Cu', 'energy'],
  ['Zinc', 'Zn', 'battery'],
  ['Germanium', 'Ge', 'stability'],
  ['Arsenic', 'As', 'charge'],
  ['Rubidium', 'Rb', 'boost'],
  ['Iron', 'Fe', 'shield'],
  ['Silver', 'Ag', 'energy'],
  ['Cadmium', 'Cd', 'battery'],
  ['Indium', 'In', 'energy'],
  ['Tin', 'Sn', 'shield'],
  ['Iodine', 'I', 'charge'],
  ['Caesium', 'Cs', 'boost'],
  ['Lanthanum', 'La', 'energy'],
  ['Praseodymium', 'Pr', 'energy'],
  ['Europium', 'Eu', 'charge'],
  ['Gadolinium', 'Gd', 'shield'],
  ['Holmium', 'Ho', 'boost'],
  ['Tantalum', 'Ta', 'battery'],
  ['Tungsten', 'W', 'shield'],
  ['Osmium', 'Os', 'stability'],
  ['Dysprosium', 'Dy', 'boost'],
  ['Platinum', 'Pt', 'energy'],
  ['Gold', 'Au', 'charge'],
  ['Mercury', 'Hg', 'cooling'],
  ['Lead', 'Pb', 'shield'],
  ['Bismuth', 'Bi', 'stability'],
  ['Radium', 'Ra', 'boost'],
  ['Uranium', 'U', 'boost'],
  ['Plutonium', 'Pu', 'boost'],
  ['Actinium', 'Ac', 'energy'],
  ['Fermium', 'Fm', 'charge'],
  ['Americium', 'Am', 'charge'],
  ['Einsteinium', 'Es', 'energy'],
  ['Mendelevium', 'Md', 'stability'],
  ['Nobelium', 'No', 'stability'],
  ['Rutherfordium', 'Rf', 'shield'],
  ['Seaborgium', 'Sg', 'shield'],
  ['Copernicium', 'Cn', 'battery'],
  ['Flerovium', 'Fl', 'stability'],
  ['Moscovium', 'Mc', 'charge'],
  ['Livermorium', 'Lv', 'energy'],
].map(([name, symbol, effect]) => ({ name, symbol, effect }));

export function getElementForParticle(particle) {
  return DARK_MATERIAL_ELEMENTS[particle.id % DARK_MATERIAL_ELEMENTS.length];
}

export function generateUniqueSpinNumber(usedNumbers) {
  let number = 1000000 + Math.floor(Math.random() * 9000000);
  while (usedNumbers.has(number)) {
    number = number === 9999999 ? 1000000 : number + 1;
  }
  usedNumbers.add(number);
  return number;
}

export const SPIN_COMPANIES = [
  'Tata Group',
  'Reliance Industries',
  'Infosys',
  'Microsoft',
  'Samsung',
  'Toyota',
  'Amazon',
  'Google',
];

export function getCompanyForSpinNumber(spinNumber) {
  return SPIN_COMPANIES[spinNumber % SPIN_COMPANIES.length];
}

export function generateXenon(currentAmount, collisionCount) {
  return Number((currentAmount + collisionCount * XENON_PER_COLLISION).toFixed(2));
}

export function hasCoolingCharge(currentAmount) {
  return Number.isFinite(currentAmount) && currentAmount >= XENON_PER_COOL_MINUTE;
}

export function consumeXenon(currentAmount, elapsedMs) {
  const remainingAmount = Math.max(
    0,
    currentAmount - (elapsedMs * XENON_PER_COOL_MINUTE) / 60000,
  );
  return remainingAmount < 0.005 ? 0 : remainingAmount;
}

export const AXION_GAS_PER_COLLISION = XENON_PER_COLLISION;
export const AXION_GAS_PER_COOL_MINUTE = XENON_PER_COOL_MINUTE;
export const generateAxionGas = generateXenon;
export const consumeAxionGas = consumeXenon;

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
    return { particles, collisionCount, detections: [] };
  }

  const detections = particles
    .filter((particle) => collidedIds.has(particle.id))
    .map((particle) => getElementForParticle(particle));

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
    detections,
  };
}
