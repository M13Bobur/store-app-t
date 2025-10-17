import { HapticTab } from '@/components/haptic-tab';
import { Colors } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons'; // Expo ikon kutubxonasi
import { Tabs } from 'expo-router';
import React from 'react';

export default function TabLayout() {
  return (
    <Tabs
      initialRouteName="index"
      screenOptions={{
        tabBarActiveTintColor: Colors.tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
        <Tabs.Screen
          name="product"
          options={{
            title: 'Product',
            tabBarIcon: ({ color, size }) => <Ionicons name="file-tray-full-outline" size={size ?? 28} color={color} />,
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => <Ionicons name="clipboard-outline" size={size ?? 28} color={color} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ color, size }) => <Ionicons name="options-outline" size={size ?? 28} color={color} />,
          }}
        />
    </Tabs>
  );
}
