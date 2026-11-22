const { describe, it, expect } = require('@jest/globals');
const {
  consumeAxionGas,
  generateAxionGas,
  getDarkMatterPosition,
  hasCoolingCharge,
  resolveDarkMatterCollisions,
} = require('./darkMatter');

describe('dark matter game mechanics', () => {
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
