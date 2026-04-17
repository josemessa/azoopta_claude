import { createContext, useContext, useCallback, useMemo, type ReactNode } from 'react';
import i18next from 'i18next';

type Language = 'es' | 'en';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const language = i18next.language as Language;

  const t = useCallback((key: string) => {
    return i18next.t(key) as string;
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    i18next.changeLanguage(lang);
    localStorage.setItem('language', lang);
  }, []);

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
