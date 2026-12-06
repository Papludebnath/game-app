const { describe, it, expect } = require('@jest/globals');
const { isPlaceholderAppId } = require('./facebookConfig');

describe('isPlaceholderAppId', () => {
  it('accepts a normal numeric App ID', () => {
    expect(isPlaceholderAppId('1234567890123456')).toBe(false);
  });

  it('treats the all-zero App ID as unconfigured', () => {
    expect(isPlaceholderAppId('000000000000000')).toBe(true);
  });

  it('treats empty, missing and non-numeric values as unconfigured', () => {
    expect(isPlaceholderAppId('')).toBe(true);
    expect(isPlaceholderAppId(undefined)).toBe(true);
    expect(isPlaceholderAppId('fb1234567890123456')).toBe(true);
  });
});
