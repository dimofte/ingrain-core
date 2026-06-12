import { Tabs } from 'expo-router';
import { Home, BookOpen, Target, User } from '@tamagui/lucide-icons';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          display: 'none',
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          // @ts-ignore
          tabBarTestID: 'tab-home',
          tabBarAccessibilityLabel: 'Home tab',
        }}
      />
      <Tabs.Screen
        name="course"
        options={{
          title: 'Course',
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
          // @ts-ignore
          tabBarTestID: 'tab-course',
          tabBarAccessibilityLabel: 'Course tab',
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: 'Practice',
          tabBarIcon: ({ color, size }) => <Target size={size} color={color} />,
          // @ts-ignore
          tabBarTestID: 'tab-practice',
          tabBarAccessibilityLabel: 'Practice tab',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          // @ts-ignore
          tabBarTestID: 'tab-profile',
          tabBarAccessibilityLabel: 'Profile tab',
        }}
      />
      <Tabs.Screen
        name="lessons"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
