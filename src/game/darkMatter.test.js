const { describe, it, expect, jest } = require('@jest/globals');
const {
  DARK_MATTER_PARTICLES,
  consumeAxionGas,
  generateAxionGas,
  DARK_MATERIAL_ELEMENTS,
  getElementForParticle,
  getDarkMatterPosition,
  getCompanyForSpinNumber,
  generateUniqueSpinNumber,
  hasCoolingCharge,
  resolveDarkMatterCollisions,
  SPIN_COMPANIES,
} = require('./darkMatter');

describe('dark matter game mechanics', () => {
  it('adds dark matter particles within the central orbit', () => {
    const addedParticles = DARK_MATTER_PARTICLES.slice(14);

    expect(DARK_MATTER_PARTICLES).toHaveLength(312);
    expect(addedParticles.length).toBeGreaterThan(0);
    expect(
      addedParticles.every((particle) => Math.hypot(particle.x, particle.y) <= 72),
    ).toBe(true);
  });

  it('generates and consumes axion gas at the game rates', () => {
    expect(generateAxionGas(0, 1)).toBe(0.5);
    expect(consumeAxionGas(0.5, 30000)).toBeCloseTo(0.25, 5);
    expect(consumeAxionGas(0.5, 60000)).toBe(0);
  });

  it('requires enough Axion gas for a full minute of cooling', () => {
    expect(hasCoolingCharge(0.49)).toBe(false);
    expect(hasCoolingCharge(0.5)).toBe(true);
    expect(hasCoolingCharge(Number.NaN)).toBe(false);
  });

  it('includes the requested dark-material element symbols', () => {
    expect(DARK_MATERIAL_ELEMENTS.length).toBeGreaterThanOrEqual(55);
    expect(DARK_MATERIAL_ELEMENTS.map((element) => element.name)).toEqual(
      expect.arrayContaining([
        'Xenon',
        'Radon',
        'Argon',
        'Helium',
        'Neon',
        'Krypton',
        'Oganesson',
        'Oxygen',
        'Carbon',
        'Hydrogen',
        'Nitrogen',
        'Lithium',
        'Strontium',
        'Yttrium',
        'Barium',
        'Vanadium',
        'Zinc',
        'Holmium',
        'Tungsten',
        'Gold',
        'Uranium',
        'Plutonium',
        'Actinium',
        'Fermium',
      ]),
    );
  });

  it('assigns a stable element symbol to each particle', () => {
    const particle = { id: 0 };
    expect(getElementForParticle(particle)).toMatchObject({
      name: 'Xenon',
      symbol: 'Xe',
      effect: 'cooling',
    });
  });

  it('generates unique seven-digit numbers for completed spins', () => {
    const usedNumbers = new Set();
    const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.1);

    const firstNumber = generateUniqueSpinNumber(usedNumbers);
    const secondNumber = generateUniqueSpinNumber(usedNumbers);

    expect(firstNumber).toBeGreaterThanOrEqual(1000000);
    expect(firstNumber).toBeLessThanOrEqual(9999999);
    expect(secondNumber).not.toBe(firstNumber);
    randomSpy.mockRestore();
  });

  it('assigns a stable major company match to each spin number', () => {
    const spinNumber = 1234567;

    expect(SPIN_COMPANIES).toEqual(
      expect.arrayContaining(['Tata Group', 'Reliance Industries', 'Microsoft']),
    );
    expect(getCompanyForSpinNumber(spinNumber)).toBe(
      SPIN_COMPANIES[spinNumber % SPIN_COMPANIES.length],
    );
  });

  it('pulls particles toward the game black hole', () => {
    const particle = { id: 0, x: 60, y: 0, size: 4 };
    const position = getDarkMatterPosition(particle, { x: 0, y: 0 });

    expect(position.x).toBeLessThan(particle.x);
    expect(position.distanceToBlackHole).toBeLessThan(60);
  });

  it('counts a hit and removes the hit particle plus one other', () => {
    const particles = [
      { id: 0, x: 20, y: 0, size: 4 },
      { id: 1, x: 150, y: 0, size: 4 },
      { id: 2, x: 0, y: 150, size: 4 },
    ];

    const result = resolveDarkMatterCollisions(particles, { x: 0, y: 0 });

    expect(result.collisionCount).toBe(1);
    expect(result.particles.map((particle) => particle.id)).toEqual([2]);
  });
});
