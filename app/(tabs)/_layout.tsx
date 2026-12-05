import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChatCircle, House, Plus, UserCircle } from '../../components/icons';
import { colors } from '../../constants/theme';

function greeting() {
  const hour = new Date().getHours();
  return `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}!`;
}

// Boxes the current tab so it reads without relying on color.
function TabIcon({ focused, children }: PropsWithChildren<{ focused: boolean }>) {
  return <View style={[styles.icon, focused && styles.iconActive]}>{children}</View>;
}

// Footer navigation. The tab bar pads itself above the phone's system buttons.
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.line },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: greeting(),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <House size={26} color={color as string} weight={focused ? 'fill' : 'regular'} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Create',
          tabBarIcon: () => (
            <View style={styles.create}>
              <Plus size={24} color={colors.onPrimary} weight="bold" />
            </View>
          ),
        }}
        listeners={{
          // Opens the form as its own screen so it starts fresh each time.
          tabPress: (e) => {
            e.preventDefault();
            router.push('/activity/new');
          },
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: 'Chats',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <ChatCircle size={26} color={color as string} weight={focused ? 'fill' : 'regular'} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <UserCircle size={26} color={color as string} weight={focused ? 'fill' : 'regular'} />
            </TabIcon>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  create: {
    width: 44,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  icon: {
    width: 48,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
});
