import { LANGUAGES, TEXTS, useLanguage } from '../i18n/language';
import './LanguageSelector.css';

export function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="language" role="group" aria-label={t.language}>
      {LANGUAGES.map(({ value, name, short }) => (
        <button
          key={value}
          type="button"
          lang={TEXTS[value].htmlLang}
          aria-pressed={value === language}
          onClick={() => setLanguage(value)}
        >
          <span className="language__name">{name}</span>
          <span className="language__short" aria-hidden="true">
            {short}
          </span>
        </button>
      ))}
    </div>
  );
}
