// Native implementation of the Facebook bridge (Android and iOS).
// facebookAuth.js mirrors this API for the web build, so keep the two in sync.

import { NativeModules, Platform } from 'react-native';
import {
  AccessToken,
  AppEventsLogger,
  LoginManager,
  Profile,
} from 'react-native-fbsdk-next';
import {
  FACEBOOK_ANDROID_LOGIN_BEHAVIOR,
  FACEBOOK_LOGIN_PERMISSIONS,
  FACEBOOK_EVENT_NAMES,
  isFacebookConfigured,
} from './facebookConfig';
import { isFacebookEventsEnabled } from './facebookEventConsent';

const NOT_CONFIGURED_MESSAGE =
  'Facebook is not configured yet. Replace the placeholder App ID and client token in app.json, then rebuild the app.';

export const FACEBOOK_UNSUPPORTED_MESSAGE =
  'This install does not include the Facebook SDK. Rebuild the app to turn Facebook on.';

// The JavaScript package is always bundled, but its native counterparts only
// exist after a rebuild that includes react-native-fbsdk-next. Checking them
// keeps the rest of the app usable on older installs instead of crashing.
const hasNativeModule = Boolean(
  NativeModules.FBLoginManager &&
    NativeModules.FBAppEventsLogger &&
    NativeModules.FBSettings,
);

export const FACEBOOK_SUPPORTED = hasNativeModule;

// Kept here so the events bridge can reapply it after the SDK's event store
// exists; setting it earlier is silently dropped by the Facebook SDK.
let activeFacebookUserId = null;

export function getFacebookUserId() {
  return activeFacebookUserId;
}

function assertReady() {
  if (!hasNativeModule) {
    throw new Error(FACEBOOK_UNSUPPORTED_MESSAGE);
  }
  if (!isFacebookConfigured) {
    throw new Error(NOT_CONFIGURED_MESSAGE);
  }
}

function mapSession(profile, token) {
  const id = profile?.userID ?? token.userID ?? null;
  return {
    id,
    name: profile?.name ?? null,
    firstName: profile?.firstName ?? null,
    email: profile?.email ?? null,
    imageUrl: profile?.imageURL ?? null,
    permissions: token.permissions ?? [],
    expiresAt: token.expirationTime ?? null,
  };
}

// The SDK initialises itself from the plugin metadata on Android and from the
// application delegate on iOS. This only reattaches the analytics user id to a
// token that survived a restart.
export async function initializeFacebook() {
  if (!hasNativeModule || !isFacebookConfigured) {
    return undefined;
  }

  try {
    // The App Events store does not exist yet this early, so only remember the
    // id here. facebookEvents.native.js applies it right after the first event
    // is logged, which is when the SDK has created the store.
    const token = await AccessToken.getCurrentAccessToken();
    activeFacebookUserId = token?.userID ?? null;
  } catch {
    // A missing or stale token simply means the user is signed out.
  }
  return undefined;
}

export async function getStoredFacebookSession() {
  if (!hasNativeModule || !isFacebookConfigured) {
    return null;
  }

  const token = await AccessToken.getCurrentAccessToken();
  if (!token) {
    return null;
  }

  if (typeof token.expirationTime === 'number' && token.expirationTime <= Date.now()) {
    LoginManager.logOut();
    AppEventsLogger.setUserID(null);
    return null;
  }

  const profile = await Profile.getCurrentProfile().catch(() => null);
  return mapSession(profile, token);
}

export async function signInToFacebook() {
  assertReady();

  let result;
  try {
    if (Platform.OS === 'android') {
      LoginManager.setLoginBehavior(FACEBOOK_ANDROID_LOGIN_BEHAVIOR);
    }
    result = await LoginManager.logInWithPermissions(FACEBOOK_LOGIN_PERMISSIONS);
  } catch (error) {
    if (error?.code === 'E_CANCELLED') {
      return { status: 'cancelled', session: null };
    }
    throw new Error(
      error?.message
        ? `Facebook sign-in failed. ${error.message}`
        : 'Facebook sign-in failed. Check the App ID, client token and key hash, then try again.',
    );
  }

  if (result.isCancelled) {
    return { status: 'cancelled', session: null };
  }

  const token = await AccessToken.getCurrentAccessToken();
  if (!token) {
    throw new Error('Facebook approved the login but returned no access token.');
  }

  const profile = await Profile.getCurrentProfile().catch(() => null);
  activeFacebookUserId = token.userID;

  // Signing in is consent to attach this account, but the switch still decides
  // whether anything leaves the device.
  if (isFacebookEventsEnabled()) {
    AppEventsLogger.logEvent(FACEBOOK_EVENT_NAMES.signIn);
    AppEventsLogger.setUserID(token.userID);
  }

  return { status: 'signedIn', session: mapSession(profile, token) };
}

export function signOutOfFacebook() {
  if (!hasNativeModule) {
    return;
  }
  activeFacebookUserId = null;
  try {
    if (isFacebookEventsEnabled()) {
      AppEventsLogger.logEvent(FACEBOOK_EVENT_NAMES.signOut);
    }
    AppEventsLogger.setUserID(null);
    LoginManager.logOut();
  } catch {
    // Signing out of a build without the SDK is a no-op.
  }
}
