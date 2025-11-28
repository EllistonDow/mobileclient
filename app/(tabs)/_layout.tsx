import { BlurView } from 'expo-blur';
import { Tabs, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, Compass, Grid3x3, Home, Search, ShoppingBag, User } from '@tamagui/lucide-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useCartStore } from '@/src/state/useCartStore';
import { useAuthStore } from '@/src/state/useAuthStore';

const TAB_CONFIG = [
  { name: 'home', label: 'Home', Icon: Home },
  { name: 'menu', label: 'Menu', Icon: Grid3x3 },
  { name: 'discover', label: 'Discover', Icon: Compass },
  { name: 'search', label: 'Search', Icon: Search },
  { name: 'notification', label: 'Notification', Icon: Bell },
];

export default function TabLayout() {
  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        header: () => <TopNav />,
        tabBarStyle: { display: 'none' },
      }}
      tabBar={(props) => <GlassTabBar {...props} />}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="menu" options={{ title: 'Menu' }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="notification" options={{ title: 'Notifications' }} />
    </Tabs>
  );
}

const TopNav = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const itemCount = useCartStore((state) => state.items.reduce((sum, line) => sum + line.quantity, 0));
  const customer = useAuthStore((state) => state.customer);
  return (
    <View style={[styles.topNavContainer, { paddingTop: insets.top + 12 }] }>
      <View style={styles.topNavSide}>
        <Pressable style={styles.topButton} onPress={() => router.push('/account' as never)}>
          <User color="#0f172a" size={20} />
          <Text style={styles.topButtonText}>{customer ? customer.firstname ?? customer.email : 'Account'}</Text>
        </Pressable>
      </View>
      <Text style={styles.logoText}>NTCA</Text>
      <View style={[styles.topNavSide, { justifyContent: 'flex-end' }]}>
        <Pressable style={styles.iconButton} onPress={() => router.push('/cart' as never)}>
          <ShoppingBag color="#0f172a" size={22} />
          {itemCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{Math.min(itemCount, 99)}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
};

const GlassTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();
  const tabs = useMemo(() => TAB_CONFIG.filter((tab) => state.routeNames.includes(tab.name)), [state.routeNames]);

  return (
    <View style={[styles.tabBarWrapper, { paddingBottom: Math.max(insets.bottom, 12) }] }>
      <BlurView intensity={60} tint="dark" style={styles.tabBarBlur}>
        {state.routes.map((route, index) => {
          const config = tabs.find((tab) => tab.name === route.name);
          if (!config) return null;
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? config.label;
          const isFocused = state.index === index;
          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };
          const Icon = config.Icon;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              onPress={onPress}
              style={[styles.tabButton, isFocused && styles.tabButtonActive]}
            >
              <Icon color={isFocused ? '#38bdf8' : '#cbd5f5'} size={22} />
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
                {typeof label === 'string' ? label : config.label}
              </Text>
            </Pressable>
          );
        })}
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  topNavContainer: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(15,23,42,0.08)',
  },
  topNavSide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  topButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: '#eef2ff',
  },
  topButtonText: {
    color: '#312e81',
    fontWeight: '600',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 999,
    backgroundColor: '#38bdf8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#0f172a',
    fontSize: 10,
    fontWeight: '700',
  },
  logoText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 1,
  },
  tabBarWrapper: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingHorizontal: 24,
  },
  tabBarBlur: {
    borderRadius: 32,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15,23,42,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    borderRadius: 24,
  },
  tabButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  tabLabel: {
    fontSize: 12,
    color: '#cbd5f5',
  },
  tabLabelActive: {
    color: '#38bdf8',
    fontWeight: '600',
  },
});
