const { describe, it, expect, jest: jestGlobals } = require('@jest/globals');

jestGlobals.mock('react-native-fbsdk-next', () => ({
  AppEventsLogger: {
    logEvent: jestGlobals.fn(),
    setUserID: jestGlobals.fn(),
  },
}));

jestGlobals.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __store: store,
    getItem: (key) => Promise.resolve(store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      store.set(key, value);
      return Promise.resolve();
    },
  };
});

jestGlobals.mock('./facebookAuth', () => ({
  getFacebookUserId: () => 'facebook-user-1',
}));

const { AppEventsLogger } = require('react-native-fbsdk-next');
const { setFacebookEventsEnabled } = require('./facebookEventConsent');
const { logSpinFinished, logSpinStarted } = require('./facebookEvents.native');

describe('facebookEvents consent gate', () => {
  it('logs the spin events while the switch is on', async () => {
    await setFacebookEventsEnabled(true);
    AppEventsLogger.logEvent.mockClear();

    logSpinStarted({ startingScore: 0, toolEnergy: 0 });
    logSpinFinished({ score: 12, spinNumber: 42, companyMatch: 'acme' });

    expect(AppEventsLogger.logEvent).toHaveBeenCalledTimes(2);
    expect(AppEventsLogger.logEvent.mock.calls[0][0]).toBe('pclab_spin_started');
    expect(AppEventsLogger.logEvent.mock.calls[1][0]).toBe('pclab_spin_finished');
  });

  it('sends nothing once the switch is off', async () => {
    await setFacebookEventsEnabled(false);
    AppEventsLogger.logEvent.mockClear();

    logSpinStarted({ startingScore: 3, toolEnergy: 20 });
    logSpinFinished({ score: 30, spinNumber: 7, companyMatch: 'acme' });

    expect(AppEventsLogger.logEvent).not.toHaveBeenCalled();
  });

  it('resumes logging when the switch is turned back on', async () => {
    await setFacebookEventsEnabled(true);
    AppEventsLogger.logEvent.mockClear();

    logSpinStarted({ startingScore: 0, toolEnergy: 0 });

    expect(AppEventsLogger.logEvent).toHaveBeenCalledTimes(1);
  });
});
