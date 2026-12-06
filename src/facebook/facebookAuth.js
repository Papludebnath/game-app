// Web and fallback build of the Facebook bridge. The native implementation lives
// in facebookAuth.native.js and exposes the exact same functions; Metro picks
// that file on Android and iOS and this one everywhere else.

export const FACEBOOK_SUPPORTED = false;

export const FACEBOOK_UNSUPPORTED_MESSAGE =
  'Facebook sign-in runs in the installed Android and iOS apps, not in the browser build.';

export async function initializeFacebook() {
  return undefined;
}

export function getFacebookUserId() {
  return null;
}

export async function getStoredFacebookSession() {
  return null;
}

export async function signInToFacebook() {
  throw new Error(FACEBOOK_UNSUPPORTED_MESSAGE);
}

export function signOutOfFacebook() {
  return undefined;
}
