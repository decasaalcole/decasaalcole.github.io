import { useLanguage } from '../i18n/language';
import { RichText } from './RichText';
import './About.css';

// Import metadata files
import {
  timestamp as travelTimesTimestamp,
  postal_codes,
  travel_times,
} from '../assets/data/travel_times.metadata.json';
import { total_schools, timestamp as schoolTimestamp } from '../assets/data/schools.metadata.json';

export function About() {
  const { t } = useLanguage();
  const number = (value: number) => value.toLocaleString(t.locale);
  const date = (value: string) => new Date(value).toLocaleDateString(t.locale);

  return (
    <div className="about-container">
      <h1>{t.about.title}</h1>
      <p>{t.about.intro}</p>
      <h2>{t.about.metadata}</h2>
      <ul>
        <li>
          {t.about.schools}
          <ul>
            <li>
              {t.about.schoolCount}: <strong>{number(total_schools)}</strong>
            </li>
            <li>
              {t.about.updated}: <strong>{date(schoolTimestamp)}</strong>
            </li>
          </ul>
        </li>
        <li>
          {t.about.travelTimes}
          <ul>
            <li>
              {t.about.updated}: <strong>{date(travelTimesTimestamp)}</strong>
            </li>
            <li>
              {t.about.routes}: <strong>{number(travel_times)}</strong>
            </li>
            <li>
              {t.about.zipCodes}: <strong>{number(postal_codes)}</strong>
            </li>
          </ul>
        </li>
      </ul>
      <h2>{t.about.sources}</h2>
      <ul>
        {t.about.sourceList.map((source) => (
          <li key={source}>
            <RichText text={source} />
          </li>
        ))}
      </ul>
      <h2>{t.about.contact}</h2>
      <p>
        <RichText text={t.about.contactText} />
      </p>
      <h2>{t.about.credits}</h2>
      <p>{t.about.idea}</p>
      <ul>
        <li>Alicia Rodrigo Valero</li>
      </ul>
      <p>
        <RichText text={t.about.developers} />
      </p>
      <ul>
        <li>
          <a href="https://www.linkedin.com/in/vsanjaime/">Vicent Sanjaime</a>
        </li>
        <li>
          <a href="https://www.linkedin.com/in/pedrojuanferrer/">Pedro-Juan Ferrer</a>
        </li>
        <li>
          <a href="https://jorgesanz.net">Jorge Sanz</a>
        </li>
        <li>
          <a href="https://www.linkedin.com/in/raolbal/">Rafael Oliete</a>
        </li>
        <li>
          <a href="https://www.linkedin.com/in/danigaston/">Daniel Gastón</a>
        </li>
      </ul>
      <p>{t.about.teachers}</p>
      <ul>
        <li>Alicia Rodrigo Valero</li>
        <li>Enrique Perez Monzó</li>
        <li>Laura Martínez Torres</li>
      </ul>
    </div>
  );
}
