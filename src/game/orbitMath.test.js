const { describe, it, expect } = require('@jest/globals');
const {
  getOrbitPoint,
  normalizeAngle,
  toBinaryScore,
} = require('./orbitMath');

describe('orbit game helpers', () => {
  it('normalizes angles and computes positions from the top of the orbit', () => {
    expect(normalizeAngle(-90)).toBe(270);
    const point = getOrbitPoint({ angle: 0, radius: 10, centerX: 5, centerY: 5 });
    expect(point.x).toBeCloseTo(5, 5);
    expect(point.y).toBeCloseTo(-5, 5);
  });

  it('converts the game score to actual binary', () => {
    expect(toBinaryScore(12)).toBe('1100');
    expect(toBinaryScore(0)).toBe('0');
  });
});
