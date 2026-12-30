import AsyncStorage from '@react-native-async-storage/async-storage';

/** AppLanguage 持久化 key（与 Settings 页 AsyncStorage key 命名口径一致）。 */
const LANGUAGE_KEY = '@kerala-lottery:language';

export type AppLanguage = 'chinese' | 'english' | 'malayalam';

/** 弹框选项（66:5083 三行，顺序与文案按设计稿 DSL：Chinese / English / ഭാഗ്യതാര）。 */
export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string }[] = [
  { code: 'chinese', label: 'Chinese' },
  { code: 'english', label: 'English' },
  { code: 'malayalam', label: 'ഭാഗ്യതാര' },
];

/** 代码 → 弹框/胶囊展示文案。 */
export const languageLabel = (code: AppLanguage) => LANGUAGE_OPTIONS.find((o) => o.code === code)?.label ?? 'English';

/** 默认语言（设计稿弹框默认选中 English）。 */
export const DEFAULT_LANGUAGE: AppLanguage = 'english';

/** 读取已保存的语言；无记录或值非法时返回默认 English。 */
export async function loadLanguage(): Promise<AppLanguage> {
  const stored = await AsyncStorage.getItem(LANGUAGE_KEY).catch(() => null);
  if (stored === 'chinese' || stored === 'english' || stored === 'malayalam') return stored;
  return DEFAULT_LANGUAGE;
}

/** 保存语言选择（静默失败，仅持久化用户意愿）。 */
export function saveLanguage(code: AppLanguage): void {
  AsyncStorage.setItem(LANGUAGE_KEY, code).catch(() => undefined);
}
