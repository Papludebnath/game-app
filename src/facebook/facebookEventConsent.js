// The user's choice about sending App Events to Meta. The Facebook SDK keeps
// logging after sign-out, so the switch cannot live on the access token; it is
// a separate flag, remembered on the device and applied to every event.
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'pclab.facebookEvents';
const DEFAULT_ENABLED = true;

let enabled = DEFAULT_ENABLED;
let hydrated = false;
const listeners = new Set();

function publish() {
  for (const listener of listeners) {
    listener(enabled);
  }
}

export function isFacebookEventsEnabled() {
  return enabled;
}

/** Reads the stored choice once. Safe to call from several places. */
export async function loadFacebookEventConsent() {
  if (hydrated) {
    return enabled;
  }

  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (stored === 'true' || stored === 'false') {
      enabled = stored === 'true';
    }
  } catch {
    // Without a readable store the default stands: events on, as before.
  }

  hydrated = true;
  publish();
  return enabled;
}

export async function setFacebookEventsEnabled(nextEnabled) {
  enabled = nextEnabled;
  hydrated = true;
  publish();

  try {
    await AsyncStorage.setItem(STORAGE_KEY, nextEnabled ? 'true' : 'false');
  } catch {
    // The choice still applies for this session.
  }

  return enabled;
}

export function subscribeToFacebookEventConsent(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFacebookEventConsent() {
  const [isEnabled, setIsEnabled] = useState(enabled);
  const [isReady, setIsReady] = useState(hydrated);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToFacebookEventConsent((nextEnabled) => {
      if (active) {
        setIsEnabled(nextEnabled);
      }
    });

    loadFacebookEventConsent().then((storedEnabled) => {
      if (!active) {
        return;
      }
      setIsEnabled(storedEnabled);
      setIsReady(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const setEnabled = useCallback((nextEnabled) => {
    setFacebookEventsEnabled(nextEnabled);
  }, []);

  return { isEnabled, isReady, setEnabled };
}
