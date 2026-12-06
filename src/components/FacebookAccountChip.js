import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFacebookAuth } from '../facebook/FacebookAuthProvider';
import { palette } from '../theme/palette';

export default function FacebookAccountChip({ label }) {
  const router = useRouter();
  const { isSignedIn, session, status } = useFacebookAuth();
  const checking = status === 'checking';
  const name = session?.firstName || session?.name || 'Facebook';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        isSignedIn
          ? `Signed in to Facebook as ${name}. Open account settings`
          : 'Facebook account. Open account settings'
      }
      onPress={() => router.push('/settings')}
      style={({ pressed }) => [
        styles.chip,
        isSignedIn && styles.chipSignedIn,
        pressed && styles.chipPressed,
      ]}
    >
      {isSignedIn && session?.imageUrl ? (
        <Image source={{ uri: session.imageUrl }} style={styles.avatar} accessible={false} />
      ) : (
        <View style={styles.avatarFallback}>
          <Ionicons
            name={isSignedIn ? 'person' : 'logo-facebook'}
            size={15}
            color={isSignedIn ? palette.primary : palette.muted}
          />
        </View>
      )}
      {label ? (
        <Text style={styles.label} numberOfLines={1}>
          {isSignedIn ? name : checking ? 'Checking account' : 'Sign in'}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingRight: 10,
    paddingLeft: 2,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.raised,
  },
  chipSignedIn: {
    borderColor: '#1D5E55',
    backgroundColor: '#0E2320',
  },
  chipPressed: {
    opacity: 0.7,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  avatarFallback: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: palette.text,
    fontSize: 11,
    fontWeight: '700',
    maxWidth: 96,
  },
});
