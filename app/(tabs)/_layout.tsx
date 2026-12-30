import { Tabs, useRouter, usePathname } from 'expo-router';

import { TabBar, TAB_ORDER, type TabKey } from '@/src/components/TabBar';

const TAB_ROUTE_MAP: Record<TabKey, string> = {
  home: '/',
  search: '/check',
  lotteries: '/history',
  settings: '/settings',
};

export default function TabLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const active: TabKey = TAB_ORDER.find((key) => TAB_ROUTE_MAP[key] === pathname) ?? 'home';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
      }}
      tabBar={() => (
        <TabBar
          active={active}
          onTabPress={(key) => {
            if (key !== active) router.navigate(TAB_ROUTE_MAP[key] as never);
          }}
        />
      )}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="check" options={{ title: 'Search' }} />
      <Tabs.Screen name="history" options={{ title: 'Lotteries' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
