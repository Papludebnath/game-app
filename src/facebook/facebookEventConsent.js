// The user's choice about sending App Events to Meta. The Facebook SDK keeps
// logging after sign-out, so the switch cannot live on the access token; it is
// a separate flag, remembered on the device and applied to every event.
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'pclab.facebookEvents';
const DEFAULT_ENABLED = true;

let enabled = DEFAULT_ENABLED;
let hydrated = false;
let saveFailed = false;
const listeners = new Set();
const saveListeners = new Set();

function publish() {
  for (const listener of listeners) {
    listener(enabled);
  }
}

function publishSaveState() {
  for (const listener of saveListeners) {
    listener(saveFailed);
  }
}

export function isFacebookEventsEnabled() {
  return enabled;
}

/** True when the choice could not be written, so it will reset on restart. */
export function isFacebookEventSaveFailed() {
  return saveFailed;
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

  const serialized = nextEnabled ? 'true' : 'false';
  try {
    await AsyncStorage.setItem(STORAGE_KEY, serialized);
    // Read it back: a switch that looks off but silently forgets the choice
    // would let events resume at the next launch without anyone noticing.
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    saveFailed = stored !== serialized;
  } catch {
    saveFailed = true;
  }

  publishSaveState();
  return enabled;
}

export function subscribeToFacebookEventConsent(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeToFacebookEventSaveState(listener) {
  saveListeners.add(listener);
  return () => {
    saveListeners.delete(listener);
  };
}

export function useFacebookEventConsent() {
  const [isEnabled, setIsEnabled] = useState(enabled);
  const [isReady, setIsReady] = useState(hydrated);
  const [didSaveFail, setDidSaveFail] = useState(saveFailed);

  useEffect(() => {
    let active = true;

    const unsubscribeEnabled = subscribeToFacebookEventConsent((nextEnabled) => {
      if (active) {
        setIsEnabled(nextEnabled);
      }
    });
    const unsubscribeSave = subscribeToFacebookEventSaveState((failed) => {
      if (active) {
        setDidSaveFail(failed);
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
      unsubscribeEnabled();
      unsubscribeSave();
    };
  }, []);

  const setEnabled = useCallback((nextEnabled) => {
    setFacebookEventsEnabled(nextEnabled);
  }, []);

  return { isEnabled, isReady, didSaveFail, setEnabled };
}
