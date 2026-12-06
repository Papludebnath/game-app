import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { isFacebookConfigured } from './facebookConfig';
import { loadFacebookEventConsent } from './facebookEventConsent';
import {
  FACEBOOK_SUPPORTED,
  FACEBOOK_UNSUPPORTED_MESSAGE,
  getStoredFacebookSession,
  initializeFacebook,
  signInToFacebook,
  signOutOfFacebook,
} from './facebookAuth';

const FacebookAuthContext = createContext(null);

export function FacebookAuthProvider({ children }) {
  const [status, setStatus] = useState('checking');
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;

    // The stored consent has to be known before the first event is logged, so
    // it is read alongside the SDK handshake rather than after it.
    loadFacebookEventConsent()
      .then(initializeFacebook)
      .then(getStoredFacebookSession)
      .then((storedSession) => {
        if (!active) {
          return;
        }
        setSession(storedSession);
        setStatus(storedSession ? 'signedIn' : 'signedOut');
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setSession(null);
        setStatus('signedOut');
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async () => {
    setPending(true);
    setError(null);
    try {
      const result = await signInToFacebook();
      if (result.status === 'signedIn') {
        setSession(result.session);
        setStatus('signedIn');
      }
    } catch (failure) {
      setError(failure?.message || 'Facebook sign-in failed.');
      setStatus('signedOut');
    } finally {
      setPending(false);
    }
  }, []);

  const signOut = useCallback(() => {
    signOutOfFacebook();
    setSession(null);
    setStatus('signedOut');
    setError(null);
  }, []);

  const value = useMemo(
    () => ({
      status,
      session,
      error,
      pending,
      isSignedIn: status === 'signedIn' && session !== null,
      isSupported: FACEBOOK_SUPPORTED,
      isConfigured: isFacebookConfigured,
      unsupportedMessage: FACEBOOK_UNSUPPORTED_MESSAGE,
      signIn,
      signOut,
    }),
    [status, session, error, pending, signIn, signOut],
  );

  return (
    <FacebookAuthContext.Provider value={value}>
      {children}
    </FacebookAuthContext.Provider>
  );
}

export function useFacebookAuth() {
  const context = useContext(FacebookAuthContext);
  if (context === null) {
    throw new Error('useFacebookAuth must be used within its provider.');
  }
  return context;
}
