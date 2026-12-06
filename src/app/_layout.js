import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkMatterPointsProvider } from '../game/darkMatterPoints';
import { FacebookAuthProvider } from '../facebook/FacebookAuthProvider';

const palette = {
  surface: '#090C0D',
  raised: '#111718',
  border: '#263436',
  primary: '#19D3B4',
  muted: '#91A19D',
};

const TAB_BAR_HEIGHT = 68;

export default function Layout() {
  // Android navigation bars (especially the 3-button layout) sit below the tab
  // bar. Without the bottom inset the bar is drawn under the system buttons and
  // the tab labels become unreadable and untappable.
  const insets = useSafeAreaInsets();

  return (
    <FacebookAuthProvider>
      <DarkMatterPointsProvider>
        <StatusBar style="light" />
        <Tabs
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: palette.primary,
            tabBarInactiveTintColor: palette.muted,
            tabBarStyle: {
              height: TAB_BAR_HEIGHT + insets.bottom,
              paddingTop: 6,
              paddingBottom: 8 + insets.bottom,
              backgroundColor: palette.raised,
              borderTopColor: palette.border,
            },
            tabBarIcon: ({ color, size }) => {
              const icons = {
                index: 'speedometer-outline',
                'network-tools': 'wifi-outline',
                troubleshooting: 'construct-outline',
                settings: 'settings-outline',
              };
              return <Ionicons name={icons[route.name]} size={size} color={color} />;
            },
          })}
        >
          <Tabs.Screen name="index" options={{ title: 'PC Lab' }} />
          <Tabs.Screen name="network-tools" options={{ title: 'Network' }} />
          <Tabs.Screen name="troubleshooting" options={{ title: 'Help' }} />
          <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
        </Tabs>
      </DarkMatterPointsProvider>
    </FacebookAuthProvider>
  );
}
