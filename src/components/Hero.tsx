import { ZipCodeInput } from './ZipCodeInput';
import './Hero.css';

interface HeroProps {
  zipCode: number;
  setZipCode: (zipCode: number) => void;
}

export function Hero({ zipCode, setZipCode }: HeroProps) {
  return (
    <section className="hero">
      <div className="hero__text">
        <h1>¿Qué coles tienes cerca de casa?</h1>
        <p>Escribe tu código postal y los ordenamos por tiempo de viaje en coche.</p>
      </div>
      <ZipCodeInput zipCode={zipCode} setZipCode={setZipCode} />
    </section>
  );
}
