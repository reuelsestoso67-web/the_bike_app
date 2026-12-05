import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { ChatCircle, House, PlusCircle, UserCircle } from '../../components/icons';
import { APP_NAME } from '../../constants/app';
import { colors } from '../../constants/theme';

// Footer navigation. The tab bar pads itself above the phone's system buttons.
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: APP_NAME,
          tabBarIcon: ({ color, focused }) => (
            <House size={26} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Create',
          tabBarIcon: ({ color }) => <PlusCircle size={26} color={color as string} />,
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
            <ChatCircle size={26} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <UserCircle size={26} color={color as string} weight={focused ? 'fill' : 'regular'} />
          ),
        }}
      />
    </Tabs>
  );
}
