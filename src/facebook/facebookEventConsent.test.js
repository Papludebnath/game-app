const { describe, it, expect, jest: jestGlobals } = require('@jest/globals');

jestGlobals.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  const state = { failWrites: false, forgetWrites: false };
  return {
    __store: store,
    __state: state,
    getItem: (key) => Promise.resolve(store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      if (state.failWrites) {
        return Promise.reject(new Error('storage unavailable'));
      }
      if (!state.forgetWrites) {
        store.set(key, value);
      }
      return Promise.resolve();
    },
  };
});

const storage = require('@react-native-async-storage/async-storage');
const {
  isFacebookEventSaveFailed,
  isFacebookEventsEnabled,
  loadFacebookEventConsent,
  setFacebookEventsEnabled,
  subscribeToFacebookEventConsent,
} = require('./facebookEventConsent');

describe('facebookEventConsent', () => {
  it('starts with events enabled before anything is stored', async () => {
    await expect(loadFacebookEventConsent()).resolves.toBe(true);
    expect(isFacebookEventsEnabled()).toBe(true);
  });

  it('turning the switch off stops the events and is remembered', async () => {
    await setFacebookEventsEnabled(false);

    expect(isFacebookEventsEnabled()).toBe(false);
    expect(isFacebookEventSaveFailed()).toBe(false);
    expect(storage.__store.get('pclab.facebookEvents')).toBe('false');
  });

  it('subscribers hear every change', async () => {
    const seen = [];
    const unsubscribe = subscribeToFacebookEventConsent((enabled) => seen.push(enabled));

    await setFacebookEventsEnabled(true);
    await setFacebookEventsEnabled(false);
    unsubscribe();

    expect(seen).toEqual([true, false]);
  });

  it('flags a choice that the device refused to store', async () => {
    storage.__state.failWrites = true;
    await setFacebookEventsEnabled(true);

    expect(isFacebookEventSaveFailed()).toBe(true);
    expect(isFacebookEventsEnabled()).toBe(true);

    storage.__state.failWrites = false;
  });

  it('flags a write that silently did not stick', async () => {
    // Start from an empty store, otherwise a leftover value could match the
    // read-back by accident and hide the failure.
    storage.__store.clear();
    storage.__state.forgetWrites = true;
    await setFacebookEventsEnabled(false);

    expect(isFacebookEventSaveFailed()).toBe(true);

    storage.__state.forgetWrites = false;
  });
});
