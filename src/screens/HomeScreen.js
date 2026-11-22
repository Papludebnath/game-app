import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import GameScreen from './GameScreen';
import NetworkToolScreen from './NetworkToolScreen';
import ComingSoonScreen from './ComingSoonScreen';

export default function HomeScreen() {
  const [showComingSoon, setShowComingSoon] = useState(true);
  const [activeTab, setActiveTab] = useState('game');
  const [darkMatterCount, setDarkMatterCount] = useState(0);

  const collectDarkMatter = useCallback((amount) => {
    setDarkMatterCount((count) => count + amount);
  }, []);
  const spendDarkMatter = useCallback(() => {
    setDarkMatterCount((count) => Math.max(0, count - 1));
  }, []);

  if (showComingSoon) {
    return (
      <ComingSoonScreen onPreview={() => setShowComingSoon(false)} />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <GameScreen
          visible={activeTab === 'game'}
          onDarkMatterCollected={collectDarkMatter}
        />
        <NetworkToolScreen
          visible={activeTab === 'tool'}
          darkMatterCount={darkMatterCount}
          onSpendDarkMatter={spendDarkMatter}
        />
      </View>
      <View style={styles.tabBar}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'game' }}
          onPress={() => setActiveTab('game')}
          style={({ pressed }) => [
            styles.tabButton,
            activeTab === 'game' && styles.activeTabButton,
            pressed && styles.tabPressed,
          ]}
        >
          <Text style={[styles.tabText, activeTab === 'game' && styles.activeTabText]}>
            Game
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === 'tool' }}
          onPress={() => setActiveTab('tool')}
          style={({ pressed }) => [
            styles.tabButton,
            activeTab === 'tool' && styles.activeTabButton,
            pressed && styles.tabPressed,
          ]}
        >
          <Text style={[styles.tabText, activeTab === 'tool' && styles.activeTabText]}>
            Wi-Fi Tool
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#090C0D',
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#1F2A2C',
    backgroundColor: '#0F1517',
  },
  tabButton: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    borderRadius: 12,
  },
  activeTabButton: {
    backgroundColor: '#12312D',
  },
  tabPressed: {
    opacity: 0.75,
  },
  tabText: {
    color: '#91A19D',
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#19D3B4',
  },
});
