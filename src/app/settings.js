import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FacebookAccountSection from '../components/FacebookAccountSection';

export default function SettingsScreen() {
  const [history, setHistory] = useState(true);
  const [cloudSync, setCloudSync] = useState(false);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>Privacy & storage</Text>
      <Text style={styles.title}>Settings</Text>

      <FacebookAccountSection />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Local diagnostics</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>On-device history</Text><Text style={styles.settingBody}>Keep recent checks for 30 days.</Text></View>
          <Switch value={history} onValueChange={setHistory} trackColor={{ false: '#263436', true: '#12312D' }} thumbColor={history ? '#19D3B4' : '#91A19D'} />
        </View>
        <View style={styles.settingRow}>
          <View style={styles.settingCopy}><Text style={styles.settingTitle}>Cloud sync</Text><Text style={styles.settingBody}>Disabled. Nothing leaves this device.</Text></View>
          <Switch value={cloudSync} onValueChange={setCloudSync} trackColor={{ false: '#263436', true: '#12312D' }} thumbColor={cloudSync ? '#19D3B4' : '#91A19D'} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy summary</Text>
        <View style={styles.infoRow}><Ionicons name="phone-portrait-outline" size={18} color="#19D3B4" /><Text style={styles.infoText}>Diagnostics run on the phone</Text></View>
        <View style={styles.infoRow}><Ionicons name="location-outline" size={18} color="#61A5FF" /><Text style={styles.infoText}>Foreground location only</Text></View>
        <View style={styles.infoRow}><Ionicons name="logo-facebook" size={18} color="#91A19D" /><Text style={styles.infoText}>Spins and scores are logged as Facebook app events. Signing in only attaches them to your account</Text></View>
      </View>

      <Pressable style={styles.resetButton}><Text style={styles.resetText}>Clear local history</Text></Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#090C0D' },
  content: { padding: 16, paddingBottom: 28 },
  eyebrow: { color: '#19D3B4', fontSize: 11, textTransform: 'uppercase', fontWeight: '800' },
  title: { color: '#EDF7F4', fontSize: 26, fontWeight: '800', marginTop: 6, marginBottom: 16 },
  section: { backgroundColor: '#111718', borderWidth: 1, borderColor: '#263436', borderRadius: 10, padding: 14, marginBottom: 12 },
  sectionTitle: { color: '#EDF7F4', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  settingRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#263436', marginTop: 10, paddingTop: 10 },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { color: '#EDF7F4', fontSize: 14, fontWeight: '700' },
  settingBody: { color: '#91A19D', fontSize: 12, lineHeight: 18, marginTop: 4 },
  infoRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#263436', marginTop: 8, paddingTop: 8 },
  infoText: { color: '#EDF7F4', fontSize: 13 },
  resetButton: { height: 46, borderRadius: 8, borderWidth: 1, borderColor: '#263436', backgroundColor: '#111718', alignItems: 'center', justifyContent: 'center' },
  resetText: { color: '#EDF7F4', fontSize: 14, fontWeight: '700' },
});
