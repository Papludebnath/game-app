// Native App Events bridge. Events are queued by the Facebook SDK and flushed
// in the background, so logging never blocks a frame of the spin animation.

import { AppEventsLogger } from 'react-native-fbsdk-next';
import { FACEBOOK_EVENT_NAMES } from './facebookConfig';
import { isFacebookEventsEnabled } from './facebookEventConsent';
import { getFacebookUserId } from './facebookAuth';

// Keeps the SDK's analytics user id in step with the "Share usage with
// Facebook" switch: turning it off drops the id so later events carry nothing.
export function applyFacebookEventConsent(nextEnabled) {
  try {
    if (!nextEnabled) {
      AppEventsLogger.setUserID(null);
      return;
    }

    const userId = getFacebookUserId();
    if (userId) {
      AppEventsLogger.setUserID(userId);
    }
  } catch {
    // A build without the SDK has nothing to reset.
  }
}

export function logFacebookEvent(name, parameters) {
  if (!isFacebookEventsEnabled()) {
    return;
  }

  try {
    if (parameters) {
      AppEventsLogger.logEvent(name, parameters);
    } else {
      AppEventsLogger.logEvent(name);
    }

    // Logging the first event creates the SDK's event store. Setting the user
    // id before that happens is dropped by the Facebook SDK, so it is applied
    // after the log call instead. The call is cheap and idempotent.
    const userId = getFacebookUserId();
    if (userId) {
      AppEventsLogger.setUserID(userId);
    }
  } catch {
    // Analytics must never break gameplay on an install without the SDK.
  }
}

export function logSpinStarted({ startingScore, toolEnergy }) {
  logFacebookEvent(FACEBOOK_EVENT_NAMES.spinStarted, {
    starting_score: startingScore,
    tool_energy: toolEnergy,
  });
}

export function logSpinFinished({ score, spinNumber, companyMatch }) {
  logFacebookEvent(FACEBOOK_EVENT_NAMES.spinFinished, {
    score,
    spin_number: spinNumber,
    company_match: companyMatch || 'unmatched',
  });
}
