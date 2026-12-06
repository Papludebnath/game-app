const { describe, it, expect } = require('@jest/globals');
const { isPlaceholderAppId, getFacebookPageUrl } = require('./facebookConfig');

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

describe('getFacebookPageUrl', () => {
  it('returns null while no page is configured', () => {
    expect(getFacebookPageUrl('')).toBeNull();
    expect(getFacebookPageUrl('   ')).toBeNull();
    expect(getFacebookPageUrl(undefined)).toBeNull();
  });

  it('turns a bare handle into a page link', () => {
    expect(getFacebookPageUrl('pclab')).toBe('https://www.facebook.com/pclab');
    expect(getFacebookPageUrl('/pclab')).toBe('https://www.facebook.com/pclab');
  });

  it('keeps a full link and upgrades http to https', () => {
    expect(getFacebookPageUrl('https://www.facebook.com/pclab')).toBe(
      'https://www.facebook.com/pclab',
    );
    expect(getFacebookPageUrl('http://facebook.com/pclab')).toBe('https://facebook.com/pclab');
  });

  it('ignores surrounding spaces', () => {
    expect(getFacebookPageUrl('  pclab  ')).toBe('https://www.facebook.com/pclab');
    expect(getFacebookPageUrl('  https://fb.me/pclab  ')).toBe('https://fb.me/pclab');
  });
});
