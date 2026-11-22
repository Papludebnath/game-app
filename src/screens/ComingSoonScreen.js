import React from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function ComingSoonScreen({ onPreview }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.background}>
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.copy}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowLine} />
              <Text style={styles.eyebrow}>শীঘ্রই আসছে</Text>
            </View>

            <Text style={styles.title}>
              নতুন ইন্টারনেট{'\n'}
              <Text style={styles.titleAccent}>ম্যানেজমেন্ট টুল</Text>
            </Text>

            <Text style={styles.description}>
              আপনার আশপাশের উপলব্ধ Wi‑Fi ও ইন্টারনেট সংযোগ শনাক্ত করে
              সংযোগ ব্যবস্থাপনাকে আরও সহজ ও স্মার্ট করতে সাহায্য করবে।
            </Text>

            <View style={styles.features}>
              {['দ্রুত', 'সহজ', 'স্মার্ট'].map((feature) => (
                <View style={styles.feature} key={feature}>
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={onPreview}
              style={({ pressed }) => [
                styles.previewButton,
                pressed && styles.previewButtonPressed,
              ]}
            >
              <Text style={styles.previewButtonText}>প্রিভিউ দেখুন</Text>
              <Text style={styles.previewArrow}>→</Text>
            </Pressable>

            <Text style={styles.fineprint}>
              ফ্রি ব্যবহারের সুবিধা ও কার্যকারিতা অ্যাপের চূড়ান্ত সংস্করণে নিশ্চিত হবে।
            </Text>
          </View>

          <View style={styles.visual}>
            <View style={styles.phone}>
              <View style={styles.phoneNotch} />
              <View style={styles.screen}>
                <View style={styles.wifiGraphic}>
                  <View style={[styles.wifiArc, styles.arcOuter]} />
                  <View style={[styles.wifiArc, styles.arcMiddle]} />
                  <View style={[styles.wifiArc, styles.arcInner]} />
                  <View style={styles.wifiDot} />
                </View>
                <View style={styles.networkCard}>
                  <View style={styles.statusDot} />
                  <Text style={styles.networkName}>Available Wi‑Fi</Text>
                  <View style={styles.signalBars}>
                    <View style={[styles.bar, styles.barOne]} />
                    <View style={[styles.bar, styles.barTwo]} />
                    <View style={[styles.bar, styles.barThree]} />
                  </View>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#071410' },
  background: { flex: 1, overflow: 'hidden', backgroundColor: '#071410' },
  glowTop: {
    position: 'absolute',
    width: 260,
    height: 260,
    right: -120,
    top: -130,
    borderRadius: 130,
    backgroundColor: 'rgba(44, 211, 171, 0.14)',
  },
  glowBottom: {
    position: 'absolute',
    width: 220,
    height: 220,
    left: -130,
    bottom: -110,
    borderRadius: 110,
    backgroundColor: 'rgba(36, 147, 124, 0.10)',
  },
  content: { flexGrow: 1, minHeight: '100%', paddingBottom: 20 },
  copy: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingTop: 34,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  eyebrowLine: {
    width: 38,
    height: 4,
    marginRight: 10,
    borderRadius: 99,
    backgroundColor: '#67E0BE',
  },
  eyebrow: { color: '#67E0BE', fontSize: 16, fontWeight: '800' },
  title: {
    color: '#FFFFFF',
    fontSize: 43,
    lineHeight: 51,
    letterSpacing: -1.5,
    fontWeight: '900',
  },
  titleAccent: { color: '#58DEB8' },
  description: {
    marginTop: 18,
    color: '#CEDFD9',
    fontSize: 16,
    lineHeight: 27,
  },
  features: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 20,
  },
  feature: {
    borderWidth: 1,
    borderColor: 'rgba(98, 222, 187, 0.22)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: 'rgba(74, 196, 163, 0.08)',
  },
  featureText: { color: '#84ECCF', fontSize: 14, fontWeight: '800' },
  previewButton: {
    width: 178,
    height: 52,
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: '#55DEB7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewButtonPressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  previewButtonText: { color: '#092019', fontSize: 15, fontWeight: '900' },
  previewArrow: { marginLeft: 10, color: '#092019', fontSize: 22 },
  fineprint: {
    marginTop: 16,
    color: '#91AAA3',
    fontSize: 12,
    lineHeight: 19,
  },
  visual: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 26,
  },
  phone: {
    width: 230,
    height: 390,
    borderWidth: 8,
    borderColor: '#1A302A',
    borderRadius: 38,
    backgroundColor: '#0A1713',
    overflow: 'hidden',
  },
  phoneNotch: {
    position: 'absolute',
    zIndex: 3,
    width: 72,
    height: 18,
    left: 71,
    top: 7,
    borderRadius: 99,
    backgroundColor: '#050909',
  },
  screen: {
    flex: 1,
    margin: 8,
    borderRadius: 25,
    alignItems: 'center',
    overflow: 'hidden',
    backgroundColor: '#091713',
  },
  wifiGraphic: {
    width: 170,
    height: 190,
    marginTop: 42,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  wifiArc: {
    position: 'absolute',
    borderWidth: 7,
    borderTopColor: '#4FD5AD',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRadius: 999,
  },
  arcOuter: { width: 164, height: 164, bottom: 8 },
  arcMiddle: { width: 112, height: 112, bottom: 35 },
  arcInner: { width: 62, height: 62, bottom: 61 },
  wifiDot: {
    width: 24,
    height: 24,
    marginBottom: 53,
    borderRadius: 12,
    backgroundColor: '#67E4C1',
  },
  networkCard: {
    width: 184,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(115, 226, 194, 0.16)',
    backgroundColor: '#10251F',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: '#58DEB8',
  },
  networkName: { color: '#BED4CD', fontSize: 10 },
  signalBars: {
    height: 15,
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  bar: { width: 4, marginLeft: 2, borderRadius: 3, backgroundColor: '#58DEB8' },
  barOne: { height: 5 },
  barTwo: { height: 9 },
  barThree: { height: 14 },
});
