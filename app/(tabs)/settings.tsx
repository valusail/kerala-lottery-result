import { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, Switch, Linking, useColorScheme, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';

type Appearance = 'system' | 'light' | 'dark';
const APPEARANCE_KEY = '@kerala-lottery:appearance';
const ALERTS_KEY = '@kerala-lottery:draw-alerts';

/** 设置页：Draw alerts、Appearance、官方链接、隐私说明。无注册前置。 */
export default function SettingsScreen() {
  const [appearance, setAppearance] = useState<Appearance>('system');
  const [alertsOn, setAlertsOn] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const systemScheme = useColorScheme();

  useEffect(() => {
    (async () => {
      const [a, al] = await Promise.all([
        AsyncStorage.getItem(APPEARANCE_KEY).catch(() => null),
        AsyncStorage.getItem(ALERTS_KEY).catch(() => null),
      ]);
      if (a === 'light' || a === 'dark' || a === 'system') setAppearance(a);
      if (al === '1') setAlertsOn(true);
    })();
  }, []);

  const effectiveScheme: 'light' | 'dark' =
    appearance === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : appearance;

  const saveAppearance = async (next: Appearance) => {
    setAppearance(next);
    await AsyncStorage.setItem(APPEARANCE_KEY, next).catch(() => undefined);
  };

  const toggleAlerts = async (value: boolean) => {
    setAlertsOn(value);
    await AsyncStorage.setItem(ALERTS_KEY, value ? '1' : '0').catch(() => undefined);
    // 首版推送渠道（FCM/APNs）随后端联调接入，此处先持久化用户意愿。
    Toast.show(value ? 'Draw alerts on — you will be notified when results are published' : 'Draw alerts turned off');
  };

  const openExternal = (url: string) => {
    Linking.openURL(url).catch(() => Toast.show('Unable to open link'));
  };

  return (
    <View style={styles.screen}>
      <PageHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Settings</Text>

        <Text style={styles.groupTitle}>General</Text>
        <View style={styles.group}>
          <View style={styles.row}>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Draw alerts</Text>
              <Text style={styles.rowSub}>Get notified when new results are published</Text>
            </View>
            <Switch
              value={alertsOn}
              onValueChange={toggleAlerts}
              trackColor={{ true: Colors.primary, false: Colors.border }}
              thumbColor={Colors.white}
              accessibilityLabel="Draw alerts"
            />
          </View>
          <View style={styles.divider} />
          <Pressable
            accessibilityRole="button"
            style={styles.row}
            onPress={() => Toast.show('Language options: English, Chinese, Malayalam (coming soon)')}
          >
            <Image source={Images.globe} style={styles.rowIcon} resizeMode="contain" />
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Language</Text>
              <Text style={styles.rowSub}>English · Chinese · Malayalam</Text>
            </View>
            <Image source={Images.chevronRight} style={styles.chevron} resizeMode="contain" />
          </Pressable>
        </View>

        <Text style={styles.groupTitle}>Appearance</Text>
        <View style={styles.group}>
          <View style={styles.segment}>
            {(['system', 'light', 'dark'] as Appearance[]).map((mode) => {
              const isOn = appearance === mode;
              return (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isOn }}
                  style={[styles.segmentItem, isOn ? styles.segmentItemOn : null]}
                  onPress={() => saveAppearance(mode)}
                >
                  <Text style={[styles.segmentText, { color: isOn ? Colors.primary : Colors.muted }]}>
                    {mode[0].toUpperCase() + mode.slice(1)}
                  </Text>
                  {isOn ? <View style={styles.segmentIndicator} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={styles.groupTitle}>About</Text>
        <View style={styles.group}>
          <Pressable
            accessibilityRole="button"
            style={styles.row}
            onPress={() => openExternal('https://keralalotteries.kerala.gov.in')}
          >
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Official Kerala Lottery website</Text>
              <Text style={styles.rowSub}>Verify any result before claiming a prize</Text>
            </View>
            <Image source={Images.chevronRight} style={styles.chevron} resizeMode="contain" />
          </Pressable>
          <View style={styles.divider} />
          <Pressable accessibilityRole="button" style={styles.row} onPress={() => setPrivacyOpen((v) => !v)}>
            <Image source={Images.lock} style={styles.rowIcon} resizeMode="contain" />
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Privacy policy</Text>
              <Text style={styles.rowSub}>What this app stores and sends</Text>
            </View>
            <Image source={Images.chevronDown} style={styles.chevron} resizeMode="contain" />
          </Pressable>
          {privacyOpen ? (
            <View style={styles.privacyPanel}>
              <Text style={styles.privacyText}>
                This app only stores your appearance preference and alert setting locally on this device. No ticket
                numbers, ticket images or personal information are uploaded. Querying results never requires an account.
                {effectiveScheme === 'dark' ? ' (Dark mode selected.)' : ''}
              </Text>
            </View>
          ) : null}
          <View style={styles.divider} />
          <Text style={styles.version}>Kerala Lottery Results · V1.1</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingVertical: Space.x6 },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginHorizontal: Space.x8,
    marginBottom: Space.x8,
  },
  groupTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.muted,
    marginHorizontal: Space.x8,
    marginBottom: Space.x4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  group: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    marginHorizontal: Space.x8,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Space.x6,
    gap: Space.x5,
  },
  rowIcon: {
    width: 20,
    height: 20,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: FontSize.md,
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
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.borderSoft,
    marginLeft: 44,
  },
  segment: {
    flexDirection: 'row',
    margin: Space.x6,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Space.x5,
    position: 'relative',
  },
  segmentItemOn: {
    // 无背景，用下划线指示选中
  },
  segmentText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
  },
  segmentIndicator: {
    position: 'absolute',
    bottom: 0,
    left: Space.x6,
    right: Space.x6,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  privacyPanel: {
    margin: Space.x6,
    marginTop: 0,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    padding: Space.x6,
  },
  privacyText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 20,
  },
  version: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    textAlign: 'center',
    padding: Space.x6,
  },
});
