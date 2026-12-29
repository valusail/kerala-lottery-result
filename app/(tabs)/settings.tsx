import { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, Linking, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { UploadedRightArrow } from '@/src/components/UploadedArrows';
import { Switch } from '@/src/components/Switch';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';

type Appearance = 'system' | 'light' | 'dark';
const APPEARANCE_KEY = '@kerala-lottery:appearance';
const ALERTS_KEY = '@kerala-lottery:draw-alerts';

const APPEARANCE_OPTIONS: Appearance[] = ['system', 'light', 'dark'];
/** 免责声明（设计 40:3398, 12/400 lh16 #5E6662）。 */
const DISCLAIMER =
  'This prototype uses sample Kerala State Lottery resultsfor information only. It is not affiliated with, endorsed by,or operated by the Kerala State Lotteries Department. Itdoes not sell tickets and it does not predict results. Alwaysverify a winning ticket with the official gazette beforeclaiming a prize.';

/**
 * Settings 页（设计 40:3398 switch ON / 40:3790 switch OFF, 页头 40:3451）：
 * 标题 "Settings" 20/700；Alerts 单行独立卡（switch）；Appearance 标题 + 三列分段卡（选中绿字+74 绿线居中）；
 * 官网卡（独立）；About 标题 + Privacy 卡（独立）；版本行 + 免责段落。卡片 351 宽 r12 白底 1px #000@10% 描边。
 */
export default function SettingsScreen() {
  const [appearance, setAppearance] = useState<Appearance>('system');
  // 40:3398 is the default Settings frame and shows the alert switch enabled.
  const [alertsOn, setAlertsOn] = useState(true);

  useEffect(() => {
    (async () => {
      const [a, al] = await Promise.all([
        AsyncStorage.getItem(APPEARANCE_KEY).catch(() => null),
        AsyncStorage.getItem(ALERTS_KEY).catch(() => null),
      ]);
      if (a === 'light' || a === 'dark' || a === 'system') setAppearance(a);
      if (al === '1' || al === '0') setAlertsOn(al === '1');
    })();
  }, []);

  const saveAppearance = (next: Appearance) => {
    setAppearance(next);
    AsyncStorage.setItem(APPEARANCE_KEY, next).catch(() => undefined);
  };

  const toggleAlerts = (value: boolean) => {
    setAlertsOn(value);
    AsyncStorage.setItem(ALERTS_KEY, value ? '1' : '0').catch(() => undefined);
    // 首版推送渠道（FCM/APNs）随后端联调接入，先持久化用户意愿。
    Toast.show(value ? 'Draw alerts on — you will be notified when results are published' : 'Draw alerts turned off');
  };

  const openExternal = (url: string) => {
    Linking.openURL(url).catch(() => Toast.show('Unable to open link'));
  };

  return (
    <View style={styles.screen}>
      <PageHeader withHeaderShadow />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Settings</Text>

        {/* Draw alerts 独立卡（40:3398: 351×56 r12 白底 1px #000@10%, 行 32 高垂直居中, 铃铛 16×20） */}
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <Image source={Images.bell} style={styles.bellIcon} resizeMode="contain" />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Draw alerts</Text>
              {/* The Figma sample keeps this supporting copy as "Off" in both switch states. */}
              <Text style={styles.rowSub}>Off</Text>
            </View>
            <Switch value={alertsOn} onValueChange={toggleAlerts} accessibilityLabel="Draw alerts" />
          </View>
        </View>

        {/* Appearance 标题（14/600 黑, 与上卡 14, 与分段卡 12）+ 三列分段卡 */}
        <Text style={styles.groupTitle}>Appearance</Text>
        <View style={styles.segmentCard}>
          {APPEARANCE_OPTIONS.map((mode) => {
            const isOn = appearance === mode;
            return (
              <Pressable
                key={mode}
                accessibilityRole="button"
                accessibilityState={{ selected: isOn }}
                style={styles.segmentItem}
                onPress={() => saveAppearance(mode)}
              >
                <Text
                  style={[
                    styles.segmentText,
                    {
                      color: isOn ? Colors.primary : Colors.muted,
                      fontWeight: isOn ? FontWeight.semibold : FontWeight.medium,
                    },
                  ]}
                >
                  {mode[0].toUpperCase() + mode.slice(1)}
                </Text>
                {isOn ? <View style={styles.segmentIndicator} /> : null}
              </Pressable>
            );
          })}
        </View>

        {/* 官网卡（40:3398: 351×56 r12, 地球 18×17, 行 32 高垂直居中, chevron 16; 距分段卡 14, 距 About 标题 14） */}
        <Pressable
          accessibilityRole="button"
          style={[styles.card, styles.officialCard]}
          onPress={() => openExternal('https://keralalotteries.kerala.gov.in')}
        >
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <Image source={Images.globeWeb} style={styles.iconBoxImg} resizeMode="contain" />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Official Kerala Lottery website</Text>
              <Text style={styles.rowSub}>Verify any result before claiming a prize</Text>
            </View>
            <UploadedRightArrow style={styles.chevron} />
          </View>
        </Pressable>

        {/* About 标题（14/600, 与上卡 14, 与卡 12）+ Privacy 独立卡 */}
        <Text style={styles.groupTitle}>About</Text>
        <Pressable
          accessibilityRole="button"
          style={styles.card}
          onPress={() => Toast.show('Privacy policy coming soon')}
        >
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <Image source={Images.lock} style={styles.iconBoxImg} resizeMode="contain" />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Privacy policy</Text>
              <Text style={styles.rowSub}>What this app stores and sends</Text>
            </View>
            <UploadedRightArrow style={styles.chevron} />
          </View>
        </Pressable>

        {/* 版本说明（40:3398: 版本行 12/400 lh14 + 免责段落 12/400 lh16, 均灰 #5E6662） */}
        <View style={styles.aboutTextBlock}>
          <Text style={styles.versionLine}>Kerala Lottery Results · Prototype V1.1</Text>
          <Text style={styles.disclaimerLine}>{DISCLAIMER}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingTop: Space.x6,
    paddingBottom: Space.x12,
  },
  /** 页标题（40:3400: 20/700 黑, 距页头 16, 距 Alerts 卡 14） */
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginHorizontal: Space.x6,
    marginBottom: Space.x7,
  },
  /** 分组标题（40:3436/40:3446: 14/600 黑, 距上卡 14, 距下卡 12） */
  groupTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    marginHorizontal: Space.x6,
    marginTop: Space.x7,
    marginBottom: Space.x6,
  },
  /** 卡片（351 宽, r12, 白底, 1px #000@10% 描边, 左右各 12） */
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    marginHorizontal: Space.x6,
    overflow: 'hidden',
  },
  /** 行（卡片 56 高 = 上下 12 + 内容 32, 左右内边距 12, 图标 32×32 r8 #E8F3EB） */
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: Space.x6,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxImg: {
    width: 18,
    height: 18,
  },
  /** 铃铛（40:3504: 16×20, 渐变绿） */
  bellIcon: {
    width: 16,
    height: 20,
  },
  rowInfo: {
    flex: 1,
    marginLeft: 10,
  },
  rowLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  rowSub: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  chevron: {
    width: 16,
    height: 16,
  },
  /** 分段卡（40:3437: 351×44 r12, 三列均分, 白底 1px 描边, 42 内容 + 底部绿线） */
  segmentCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    height: 44,
    marginHorizontal: Space.x6,
    overflow: 'hidden',
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  segmentText: {
    fontSize: FontSize.md,
  },
  /** 选中列底部 74×2 绿线（40:3437/40:3790, 列内居中） */
  segmentIndicator: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    width: 74,
    height: 2,
    backgroundColor: Colors.primary,
  },
  /** 官网卡专用（40:3521: 距分段卡 14; 与 About 标题再 14） */
  officialCard: {
    marginTop: Space.x7,
  },
  /** 版本说明块（40:3447: 与 About 卡 14, 版本行与免责段落间 14） */
  aboutTextBlock: {
    marginHorizontal: Space.x6,
    marginTop: Space.x7,
  },
  versionLine: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 14,
  },
  disclaimerLine: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 16,
    marginTop: Space.x7,
  },
});
