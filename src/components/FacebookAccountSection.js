import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFacebookAuth } from '../facebook/FacebookAuthProvider';
import { useFacebookEventConsent } from '../facebook/facebookEventConsent';
import { applyFacebookEventConsent } from '../facebook/facebookEvents';
import { isFacebookPageConfigured } from '../facebook/facebookConfig';
import { openFacebookPage } from '../facebook/facebookPage';
import { palette } from '../theme/palette';

export default function FacebookAccountSection() {
  const {
    isSignedIn,
    isSupported,
    isConfigured,
    pending,
    error,
    session,
    unsupportedMessage,
    signIn,
    signOut,
  } = useFacebookAuth();
  const eventsConsent = useFacebookEventConsent();
  const [pageError, setPageError] = useState(null);

  const name = session?.name || session?.firstName || 'Facebook account';
  const signedInCopy = session?.email ? `${name} · ${session.email}` : name;

  const handleConsentChange = (nextEnabled) => {
    eventsConsent.setEnabled(nextEnabled);
    applyFacebookEventConsent(nextEnabled);
  };

  const handleVisitPage = async () => {
    const opened = await openFacebookPage();
    setPageError(
      opened ? null : 'The page did not open. Search for PC Lab in the Facebook app instead.',
    );
  };

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Facebook account</Text>

      {isSignedIn ? (
        <>
          <View style={styles.identityRow}>
            {session?.imageUrl ? (
              <Image
                source={{ uri: session.imageUrl }}
                style={styles.avatar}
                accessible={false}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={20} color={palette.primary} />
              </View>
            )}
            <View style={styles.identityCopy}>
              <Text style={styles.identityName} numberOfLines={1}>
                {name}
              </Text>
              <Text style={styles.identityMeta} numberOfLines={1}>
                {signedInCopy}
              </Text>
            </View>
          </View>
          <Text style={styles.body}>
            Spins and scores are logged as Facebook app events and attached to
            this account. Signing out stops attaching them to your account; the
            events themselves still reach Meta.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out of Facebook"
            onPress={signOut}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryButtonText}>Sign out</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.body}>
            Optional. Spins, scores and detection counts are logged as app
            events either way. Signing in attaches them to your Facebook account
            in Meta Events Manager.
          </Text>
          {isSupported ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue with Facebook"
              accessibilityState={{ disabled: pending, busy: pending }}
              disabled={pending}
              onPress={signIn}
              style={({ pressed }) => [
                styles.primaryButton,
                (pressed || pending) && styles.pressed,
                pending && styles.primaryButtonBusy,
              ]}
            >
              <Ionicons name="logo-facebook" size={18} color={palette.primaryInk} />
              <Text style={styles.primaryButtonText}>
                {pending ? 'Opening Facebook…' : 'Continue with Facebook'}
              </Text>
            </Pressable>
          ) : (
            <View style={styles.noteRow}>
              <Ionicons name="information-circle-outline" size={16} color={palette.muted} />
              <Text style={styles.noteText}>{unsupportedMessage}</Text>
            </View>
          )}
        </>
      )}

      {isFacebookPageConfigured ? (
        <>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Visit the PC Lab Facebook page"
            accessibilityHint="Opens the page in the Facebook app or a browser"
            onPress={handleVisitPage}
            style={({ pressed }) => [styles.pageButton, pressed && styles.pressed]}
          >
            <Ionicons name="logo-facebook" size={17} color={palette.text} />
            <Text style={styles.pageButtonText}>Visit Facebook page</Text>
            <Ionicons name="open-outline" size={14} color={palette.muted} />
          </Pressable>
          {pageError ? (
            <View style={styles.noteRow}>
              <Ionicons name="alert-circle-outline" size={16} color={palette.danger} />
              <Text style={styles.noteText}>{pageError}</Text>
            </View>
          ) : null}
        </>
      ) : null}

      {isSupported ? (
        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={styles.toggleTitle}>Share usage with Facebook</Text>
            <Text style={styles.toggleBody}>
              Spins, scores and cooling charges are counted without the account
              name. Off stops every event from this device until you turn it
              back on.
            </Text>
          </View>
          <Switch
            accessibilityRole="switch"
            accessibilityLabel="Share usage with Facebook"
            accessibilityState={{ checked: eventsConsent.isEnabled, disabled: !eventsConsent.isReady }}
            value={eventsConsent.isEnabled}
            onValueChange={handleConsentChange}
            disabled={!eventsConsent.isReady}
            trackColor={{ false: palette.border, true: '#12312D' }}
            thumbColor={eventsConsent.isEnabled ? palette.primary : palette.muted}
            ios_backgroundColor={palette.border}
          />
        </View>
      ) : null}

      {isSupported && eventsConsent.didSaveFail ? (
        <View style={styles.noteRow}>
          <Ionicons name="alert-circle-outline" size={16} color={palette.danger} />
          <Text style={styles.noteText}>
            The choice did not save on this device, so it returns to on when the
            app restarts. Events stay off until then.
          </Text>
        </View>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {!isConfigured ? (
        <View style={styles.noteRow}>
          <Ionicons name="key-outline" size={16} color={palette.danger} />
          <Text style={styles.noteText}>
            App ID is still the placeholder. See docs/facebook-setup.md, then
            rebuild the app.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  body: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarFallback: {
    backgroundColor: palette.raised,
    borderWidth: 1,
    borderColor: '#1D5E55',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityCopy: {
    flex: 1,
  },
  identityName: {
    color: palette.text,
    fontSize: 15,
    fontWeight: '700',
  },
  identityMeta: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 2,
  },
  primaryButton: {
    minHeight: 46,
    marginTop: 12,
    borderRadius: 8,
    backgroundColor: palette.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonBusy: {
    backgroundColor: '#2F4D49',
  },
  primaryButtonText: {
    color: palette.primaryInk,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 46,
    marginTop: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  pageButton: {
    minHeight: 46,
    marginTop: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.raised,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pageButtonText: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
  },
  toggleBody: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  errorText: {
    color: palette.danger,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 10,
  },
  noteText: {
    flex: 1,
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
  },
});
