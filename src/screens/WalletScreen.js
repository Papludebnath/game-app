import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDarkMatterPoints } from '../game/darkMatterPoints';
import { usePayoutWallet } from '../game/usePayoutWallet';
import {
  MIN_WITHDRAW_POINTS,
  PAYOUT_DESTINATION,
  formatRupees,
  getDestinationLines,
  getUpiPayLink,
} from '../game/payoutWallet';
import { palette } from '../theme/palette';

// The QR the Zeroone wallet shows for the gateway. It is the picture the user
// shared from WhatsApp, cropped to the code only, so it stays scannable.
const ZEROONE_QR_IMAGE = require('../../assets/zeroone-upi-qr.png');

function DestinationRow({ label, value }) {
  return (
    <View style={styles.destinationRow}>
      <Text style={styles.destinationLabel}>{label}</Text>
      <Text style={styles.destinationValue} selectable>
        {value}
      </Text>
    </View>
  );
}

export default function WalletScreen() {
  const { count } = useDarkMatterPoints();
  const { requests, requestedPoints, withdrawablePoints, submitRequest } =
    usePayoutWallet({ available: count });
  const [pointsInput, setPointsInput] = useState('');
  const [lastRequest, setLastRequest] = useState(null);
  const [error, setError] = useState(null);
  const [linkError, setLinkError] = useState(null);

  const requestedNumber = Math.floor(Number(pointsInput));
  const previewPoints =
    Number.isFinite(requestedNumber) && requestedNumber > 0 ? requestedNumber : 0;
  const canSubmit =
    previewPoints >= MIN_WITHDRAW_POINTS && previewPoints <= withdrawablePoints;

  const handleRequest = () => {
    const result = submitRequest(pointsInput);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setLastRequest(result.request);
    setPointsInput('');
  };

  const openUpiApp = async () => {
    try {
      await Linking.openURL(getUpiPayLink({ amount: previewPoints }));
      setLinkError(null);
    } catch {
      setLinkError(
        'No UPI app answered. Scan the QR code above with any UPI app instead.',
      );
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>COMBAI · PAYOUT</Text>
      <Text style={styles.title}>Wallet</Text>
      <Text style={styles.subtitle}>
        Matter points collected in the tool can be changed into rupees. The money
        comes from {PAYOUT_DESTINATION.source} through the gateway and lands in the
        saved bank account.
      </Text>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>AVAILABLE TO REQUEST</Text>
        <Text style={styles.balanceValue}>{withdrawablePoints}</Text>
        <Text style={styles.balanceCaption}>
          {formatRupees(withdrawablePoints)} · 1 point = {formatRupees(1)}
        </Text>
        <View style={styles.balanceMeta}>
          <Text style={styles.balanceMetaText}>Collected: {count} points</Text>
          <Text style={styles.balanceMetaText}>Requested: {requestedPoints} points</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Request a payout</Text>
        <Text style={styles.cardBody}>
          Points are only taken when the amount converts to at least{' '}
          {formatRupees(MIN_WITHDRAW_POINTS)}. Every request gets a reference number
          for {PAYOUT_DESTINATION.source}.
        </Text>
        <TextInput
          value={pointsInput}
          onChangeText={setPointsInput}
          keyboardType="number-pad"
          inputMode="numeric"
          placeholder="Points to withdraw"
          placeholderTextColor={palette.muted}
          style={styles.input}
          accessibilityLabel="Points to withdraw"
        />
        <View style={styles.conversionRow}>
          <Text style={styles.conversionLabel}>You receive</Text>
          <Text style={styles.conversionValue}>{formatRupees(previewPoints)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Request the payout"
          accessibilityState={{ disabled: !canSubmit }}
          disabled={!canSubmit}
          onPress={handleRequest}
          style={({ pressed }) => [
            styles.primaryButton,
            !canSubmit && styles.primaryButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>Request payout</Text>
        </Pressable>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {lastRequest ? (
          <View style={styles.receipt}>
            <Ionicons name="checkmark-circle" size={18} color={palette.primary} />
            <Text style={styles.receiptText}>
              Reference {lastRequest.reference} · {formatRupees(lastRequest.amount)} to{' '}
              {lastRequest.bankAccountNumber}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Scan and pay</Text>
        <Text style={styles.cardBody}>
          This is the Zeroone payment QR for {PAYOUT_DESTINATION.gateway}. Scan it
          with any UPI app to send the amount yourself, or open your UPI app with
          the amount filled in.
        </Text>
        <Image
          source={ZEROONE_QR_IMAGE}
          style={styles.qrImage}
          resizeMode="contain"
          accessible
          accessibilityLabel="UPI QR code for the Zeroone gateway"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open a UPI app with the payout amount"
          onPress={openUpiApp}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
        >
          <Ionicons name="qr-code-outline" size={17} color={palette.text} />
          <Text style={styles.secondaryButtonText}>
            Open UPI app · {formatRupees(previewPoints)}
          </Text>
        </Pressable>
        {linkError ? <Text style={styles.errorText}>{linkError}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Where the money goes</Text>
        {getDestinationLines().map(([label, value]) => (
          <DestinationRow key={label} label={label} value={value} />
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Requests</Text>
        {requests.length === 0 ? (
          <Text style={styles.cardBody}>
            No requests yet. Collect points in the tool and request a payout here.
          </Text>
        ) : (
          requests.map((request) => (
            <View key={request.id} style={styles.requestRow}>
              <View style={styles.requestCopy}>
                <Text style={styles.requestReference}>{request.reference}</Text>
                <Text style={styles.requestMeta}>
                  {request.points} points · {formatRupees(request.amount)} ·{' '}
                  {request.bankAccountNumber}
                </Text>
              </View>
              <Text style={styles.requestStatus}>{request.status}</Text>
            </View>
          ))
        )}
      </View>

      <Text style={styles.disclaimer}>
        The app only records the request and the reference. The transfer itself is
        made from the {PAYOUT_DESTINATION.source} wallet to your bank account, so the
        points you collected are not destroyed by sending a request.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  content: { paddingTop: 28, paddingHorizontal: 20, paddingBottom: 36 },
  eyebrow: { color: palette.primary, fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: palette.text, fontSize: 30, fontWeight: '700', marginTop: 10 },
  subtitle: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 20,
  },
  balanceCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#40365F',
    backgroundColor: '#171423',
  },
  balanceLabel: { color: '#B9A6FF', fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  balanceValue: { color: palette.text, fontSize: 36, fontWeight: '800', marginTop: 6 },
  balanceCaption: { color: palette.muted, fontSize: 13, marginTop: 2 },
  balanceMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#40365F',
  },
  balanceMetaText: { color: palette.muted, fontSize: 11 },
  card: {
    padding: 16,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: palette.raised,
    borderWidth: 1,
    borderColor: palette.border,
  },
  cardTitle: { color: palette.text, fontSize: 15, fontWeight: '700', marginBottom: 6 },
  cardBody: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  input: {
    minHeight: 46,
    marginTop: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    backgroundColor: palette.surface,
    color: palette.text,
    fontSize: 16,
  },
  conversionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  conversionLabel: { color: palette.muted, fontSize: 12 },
  conversionValue: { color: palette.primary, fontSize: 16, fontWeight: '800' },
  primaryButton: {
    minHeight: 46,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonDisabled: { backgroundColor: '#2F4D49' },
  primaryButtonText: { color: palette.primaryInk, fontSize: 14, fontWeight: '800' },
  pressed: { opacity: 0.75 },
  qrImage: {
    width: 220,
    height: 220,
    alignSelf: 'center',
    marginTop: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  secondaryButton: {
    minHeight: 46,
    marginTop: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: { color: palette.text, fontSize: 14, fontWeight: '700' },
  errorText: { color: palette.danger, fontSize: 12, lineHeight: 18, marginTop: 10 },
  receipt: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 },
  receiptText: { flex: 1, color: palette.text, fontSize: 12, lineHeight: 18 },
  destinationRow: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingTop: 8,
  },
  destinationLabel: { color: palette.muted, fontSize: 12 },
  destinationValue: { color: palette.text, fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  requestCopy: { flex: 1 },
  requestReference: { color: palette.text, fontSize: 13, fontWeight: '700' },
  requestMeta: { color: palette.muted, fontSize: 11, marginTop: 3 },
  requestStatus: { color: '#B9A6FF', fontSize: 11, fontWeight: '700' },
  disclaimer: { color: palette.muted, fontSize: 11, lineHeight: 17, marginTop: 18 },
});
