import { useState } from 'react';
import { Platform, View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { UploadedDownArrow } from '@/src/components/UploadedArrows';
import { Popup } from '@/src/components/Popup';
import { useI18n } from '@/src/i18n';

interface PageHeaderProps {
  /** 语言文案（默认 English）。点击触发 onLanguagePress。 */
  language?: string;
  onLanguagePress?: () => void;
  /** 仅首页：页头后挂浅绿装饰 band（66:4265, 375×163, 含 8 号球与票券）。 */
  withBand?: boolean;
  /** 页头底部灰色横线（非首页 tab 页统一带；首页不带）。 */
  withDivider?: boolean;
  /** 页头行底部投影（40:4266/40:3451: 0/1 r2 #000@10%），Lotteries/Settings 页头使用。 */
  withHeaderShadow?: boolean;
}

/**
 * 各 tab 顶部公共头（设计 13:1414 / 40:3451）：
 * logo 36×36（绿色 K 方块）+ 双行字标（"KERALA" 黑 "LOTTERY" 绿 / "Results" 绿 14/600）；
 * 右侧白色语言胶囊 r14.5 h30（地球 14 + English 12/600 + chevron 14）。
 */
export function PageHeader({ language, onLanguagePress, withBand, withDivider, withHeaderShadow }: PageHeaderProps) {
  const insets = useSafeAreaInsets();
  const { languageOption, options, setLanguage, t } = useI18n();
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const displayLanguage = language ?? languageOption.nativeLabel;
  const openLanguagePicker = () => {
    if (onLanguagePress) onLanguagePress();
    else setLanguagePickerOpen(true);
  };
  return (
    <>
      <View style={[styles.wrap, { paddingTop: Math.max(insets.top, 0) }]} pointerEvents="box-none">
        {withBand ? <Image source={Images.homeHeaderBand} style={styles.band} resizeMode="cover" /> : null}
        <View style={[styles.row, withHeaderShadow && styles.headerShadow]}>
          <View style={styles.brand}>
            <Image source={Images.logo} style={styles.logo} resizeMode="cover" accessibilityElementsHidden />
            <View style={styles.wordmark}>
              <Image
                source={Images.brandWordmark}
                style={styles.wordmarkImg}
                resizeMode="contain"
                accessibilityElementsHidden
              />
              <Text style={styles.results}>{t('header.results')}</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('language.current', { language: displayLanguage })}
            style={styles.langPill}
            onPress={openLanguagePicker}
          >
            <Image source={Images.globe} style={styles.globe} resizeMode="contain" />
            <Text style={styles.langText}>{displayLanguage}</Text>
            <UploadedDownArrow style={styles.chevron} />
          </Pressable>
        </View>
        {withDivider ? <View style={styles.divider} /> : null}
      </View>
      <Popup
        visible={languagePickerOpen}
        onClose={() => setLanguagePickerOpen(false)}
        title={t('language.pickerTitle')}
        maxHeight={320}
        contentStyle={styles.languagePicker}
      >
        {(dismiss) => (
          <View style={styles.languageOptions}>
            {options.map((option) => {
              const selected = option.value === languageOption.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={[styles.languageOption, selected && styles.languageOptionSelected]}
                  onPress={() => {
                    setLanguage(option.value);
                    dismiss();
                  }}
                >
                  <View style={styles.languageOptionText}>
                    <Text style={styles.languageOptionNative}>{option.nativeLabel}</Text>
                    <Text style={styles.languageOptionEnglish}>{option.label}</Text>
                  </View>
                  {selected ? <Text style={styles.languageOptionCheck}>✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </Popup>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    backgroundColor: Colors.background,
  },
  /* 页头底部灰色横线（非首页 tab 页） */
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  band: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: 163,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    zIndex: 1,
  },
  /* 页头投影（40:4266: DROP_SHADOW 0/1 r2 #000@10%；原生 shadow* / Web boxShadow） */
  headerShadow: Platform.select({
    web: {
      boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
    },
    default: {
      shadowColor: '#000000',
      shadowOpacity: 0.1,
      shadowOffset: { width: 0, height: 1 },
      shadowRadius: 2,
      elevation: 2,
    },
  }),
  brand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  /* logo 方块（40:4269: 36×36 r6） */
  logo: {
    width: 36,
    height: 36,
    borderRadius: 6,
  },
  wordmark: {
    marginLeft: 6,
  },
  /* 字标（40:4291: 134×12；下方 Results 间距 8，总高 31） */
  wordmarkImg: {
    width: 134,
    height: 12,
  },
  results: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14.5,
    height: 30,
    paddingLeft: 6,
    paddingRight: 6,
  },
  globe: {
    width: 14,
    height: 14,
    marginRight: 6,
  },
  langText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  chevron: {
    width: 14,
    height: 14,
    marginLeft: 6,
  },
  languagePicker: {
    paddingBottom: 8,
  },
  languageOptions: {
    gap: 8,
  },
  languageOption: {
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
  },
  languageOptionSelected: {
    backgroundColor: Colors.surfaceTint,
  },
  languageOptionText: {
    gap: 2,
  },
  languageOptionNative: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  languageOptionEnglish: {
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
  languageOptionCheck: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
});
