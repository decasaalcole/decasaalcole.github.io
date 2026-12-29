import { ReactNode, useEffect, useMemo, useState } from 'react';
import { getInitialLanguage, Language, LanguageContext, saveLanguage, TEXTS } from './language';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(getInitialLanguage);
  const t = TEXTS[language];

  // Screen readers and the browser's translator rely on it
  useEffect(() => {
    document.documentElement.lang = t.htmlLang;
  }, [t]);

  const value = useMemo(
    () => ({
      language,
      setLanguage: (next: Language) => {
        saveLanguage(next);
        setLanguage(next);
      },
      t,
    }),
    [language, t],
  );

  return <LanguageContext value={value}>{children}</LanguageContext>;
}
