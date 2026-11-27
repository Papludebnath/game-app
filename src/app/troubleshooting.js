import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const guides = [
  {
    title: 'Wi-Fi keeps disconnecting',
    priority: 'High',
    steps: ['Restart the phone Wi-Fi toggle.', 'Move closer to the router.', 'Forget the network and reconnect.', 'Restart the router if other devices fail too.'],
  },
  {
    title: 'App permission denied',
    priority: 'Medium',
    steps: ['Open Settings from the overview.', 'Allow location only while the app is open.', 'Return and run the device check again.'],
  },
  {
    title: 'Phone storage is nearly full',
    priority: 'Medium',
    steps: ['Remove unused downloaded apps and media.', 'Clear cache for apps you trust.', 'Keep essential files backed up before deleting.'],
  },
];

export default function TroubleshootingScreen() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>Guided checks</Text>
      <Text style={styles.title}>Troubleshooting</Text>
      <Text style={styles.subtitle}>Choose a problem and follow the safest next step.</Text>

      {guides.map((guide, index) => {
        const open = openIndex === index;
        return (
          <View key={guide.title} style={styles.card}>
            <Pressable style={styles.cardHeader} onPress={() => setOpenIndex(open ? -1 : index)}>
              <View style={styles.cardHeading}>
                <View style={[styles.priorityDot, guide.priority === 'High' && styles.priorityHigh]} />
                <View style={styles.cardTitleBlock}>
                  <Text style={styles.cardTitle}>{guide.title}</Text>
                  <Text style={styles.priority}>{guide.priority} priority</Text>
                </View>
              </View>
              <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#91A19D" />
            </Pressable>
            {open && (
              <View style={styles.steps}>
                {guide.steps.map((step, stepIndex) => (
                  <View key={step} style={styles.step}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{stepIndex + 1}</Text></View><Text style={styles.stepText}>{step}</Text></View>
                ))}
              </View>
            )}
          </View>
        );
      })}

      <View style={styles.notice}><Ionicons name="information-circle-outline" size={18} color="#61A5FF" /><Text style={styles.noticeText}>Guidance does not change device hardware or network radio settings.</Text></View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#090C0D' },
  content: { padding: 16, paddingBottom: 28 },
  eyebrow: { color: '#19D3B4', fontSize: 11, textTransform: 'uppercase', fontWeight: '800' },
  title: { color: '#EDF7F4', fontSize: 26, fontWeight: '800', marginTop: 6 },
  subtitle: { color: '#91A19D', fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 16 },
  card: { backgroundColor: '#111718', borderWidth: 1, borderColor: '#263436', borderRadius: 10, marginBottom: 10, overflow: 'hidden' },
  cardHeader: { minHeight: 68, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardHeading: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  priorityDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#d97706', marginRight: 10 },
  priorityHigh: { backgroundColor: '#dc2626' },
  cardTitleBlock: { flex: 1 },
  cardTitle: { color: '#EDF7F4', fontSize: 15, fontWeight: '700' },
  priority: { color: '#91A19D', fontSize: 12, marginTop: 3 },
  steps: { borderTopWidth: 1, borderTopColor: '#263436', padding: 14 },
  step: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  stepNumber: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#12312D', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  stepNumberText: { color: '#19D3B4', fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, color: '#EDF7F4', fontSize: 13, lineHeight: 20 },
  notice: { marginTop: 8, flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 14, borderWidth: 1, borderColor: '#263436', borderRadius: 10, backgroundColor: '#0D1213' },
  noticeText: { flex: 1, color: '#91A19D', fontSize: 12, lineHeight: 18 },
});
