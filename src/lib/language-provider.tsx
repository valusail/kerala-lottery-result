import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { DEFAULT_LANGUAGE, loadLanguage, saveLanguage, type AppLanguage } from '@/src/lib/app-language';

interface LanguageContextValue {
  /** 当前语言（挂载时异步恢复持久化值, 恢复前为默认 English）。 */
  language: AppLanguage;
  /** 选择语言：更新全局态 + 持久化 + 关闭气泡。 */
  selectLanguage: (code: AppLanguage) => void;
  /** 语言气泡是否打开（由 PageHeader 胶囊切换）。 */
  bubbleOpen: boolean;
  toggleBubble: () => void;
  closeBubble: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * App 级语言状态 Provider（app/_layout 挂载）：
 * 四个 tab 页的 PageHeader 胶囊与气泡共享同一份 language / bubbleOpen 状态与持久化。
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<AppLanguage>(DEFAULT_LANGUAGE);
  const [bubbleOpen, setBubbleOpen] = useState(false);

  useEffect(() => {
    let active = true;
    loadLanguage().then((code) => {
      if (active) setLanguage(code);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectLanguage = useCallback((code: AppLanguage) => {
    setLanguage(code);
    saveLanguage(code);
    setBubbleOpen(false);
  }, []);

  const toggleBubble = useCallback(() => setBubbleOpen((open) => !open), []);
  const closeBubble = useCallback(() => setBubbleOpen(false), []);

  return (
    <LanguageContext.Provider value={{ language, selectLanguage, bubbleOpen, toggleBubble, closeBubble }}>
      {children}
    </LanguageContext.Provider>
  );
}

/** 读取 App 级语言状态；必须在 LanguageProvider 内使用。 */
export function useAppLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useAppLanguage must be used within LanguageProvider');
  return ctx;
}
