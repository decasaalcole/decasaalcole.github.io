import { useLanguage } from '../i18n/language';
import { ZipCodeInput } from './ZipCodeInput';
import './Hero.css';

interface HeroProps {
  zipCode: number;
  setZipCode: (zipCode: number) => void;
}

export function Hero({ zipCode, setZipCode }: HeroProps) {
  const { t } = useLanguage();

  return (
    <section className="hero">
      <div className="hero__text">
        <h1>{t.hero.title}</h1>
        <p>{t.hero.text}</p>
      </div>
      <ZipCodeInput zipCode={zipCode} setZipCode={setZipCode} />
    </section>
  );
}
