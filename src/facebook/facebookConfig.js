// Keep this in sync with the react-native-fbsdk-next plugin entry in app.json.
// The plugin needs the literal value in app.json for the native build; the app
// UI reads this copy, which works the same in the native app and the web build.
const PLACEHOLDER_APP_ID = '000000000000000';

export const FACEBOOK_EVENT_NAMES = {
  signIn: 'pclab_facebook_sign_in',
  signOut: 'pclab_facebook_sign_out',
  spinStarted: 'pclab_spin_started',
  spinFinished: 'pclab_spin_finished',
};

export const FACEBOOK_LOGIN_PERMISSIONS = ['public_profile'];

// Android only. 'web_only' runs the login in a Chrome Custom Tab, which returns
// through the fb<APP_ID>:// scheme and also reuses an existing Chrome session.
// Switch to 'native_with_fallback' once the Facebook app on the device is known
// to be signed in; the native dialog is a tap faster but hands off to the
// Facebook app, and a signed-out Facebook app hijacks the flow without
// returning a token.
export const FACEBOOK_ANDROID_LOGIN_BEHAVIOR = 'web_only';

/**
 * Facebook App IDs are numeric. Anything else, or an App ID made only of
 * zeros, is the placeholder that has to be replaced before login can work.
 */
export function isPlaceholderAppId(appId) {
  if (typeof appId !== 'string' || !/^\d{6,}$/.test(appId)) {
    return true;
  }
  return /^0+$/.test(appId);
}

export const FACEBOOK_APP_ID = '1048412411614233';

export const isFacebookConfigured = !isPlaceholderAppId(FACEBOOK_APP_ID);
export { PLACEHOLDER_APP_ID };
