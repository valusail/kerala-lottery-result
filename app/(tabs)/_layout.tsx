import { useEffect } from 'react';
import { View } from 'react-native';
import { Tabs, useRouter, usePathname } from 'expo-router';

import { TabBar, TAB_ORDER, type TabKey } from '@/src/components/TabBar';
import { LanguageBubble, LanguageBubbleBackdrop } from '@/src/components/LanguageBubble';
import { useAppLanguage } from '@/src/lib/language-provider';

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
  const { language, selectLanguage, bubbleOpen, closeBubble } = useAppLanguage();

  // 切 tab / 二级页返回时自动收起弹框（弹框只属于当前 tab 的页头胶囊）
  useEffect(() => {
    closeBubble();
  }, [pathname, closeBubble]);

  return (
    <View style={styles.root}>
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
      {/* 弹框在 tab 根层渲染, 层级高于各页内容（页内容 z 为 auto）, 三行不被盖住 */}
      {bubbleOpen ? <LanguageBubbleBackdrop onRequestClose={closeBubble} /> : null}
      {bubbleOpen ? <LanguageBubble value={language} onSelect={selectLanguage} /> : null}
    </View>
  );
}

const styles = {
  root: { flex: 1 },
} as const;
