import { Link } from 'react-router-dom';
import { schoolMapRoute } from '../../helpers/map.helper';
import { directionsUrl, moreInfo } from '../../helpers/school.helper';
import {
  levelLabel,
  schoolAddress,
  schoolSchedule,
  toReadableName,
} from '../../helpers/labels.helper';
import { useLanguage } from '../../i18n/language';
import { SchoolResult } from '../../types/types';
import './CardSchool.css';

export function CardSchool({ school }: { school: SchoolResult }) {
  const { language, t } = useLanguage();
  const tel = school.tel?.trim();
  const mapRoute = schoolMapRoute(school);

  return (
    <li className="card-school">
      <div className="card-school__time">
        <strong>
          {school.time}
          <span> min</span>
        </strong>
        <span>{school.dist === 0 ? t.school.sameZipCode : `${school.dist} km`}</span>
      </div>

      <div className="card-school__info">
        <h3>{toReadableName(school.denGenEs)}</h3>
        <p className="card-school__type">
          <span className="card-school__regimen" data-regimen={school.reg}>
            {t.regimen[school.reg]}
          </span>
          {school.cra && <span>{t.school.cra}</span>}
          {school.caes && <span>{t.school.caes}</span>}
        </p>
        <p>{schoolAddress(t, school)}</p>
        <p className="card-school__detail">{schoolSchedule(t, school)}</p>
        <p className="card-school__detail">
          {t.school.code} {school.codigo}
          {tel && ` · ${t.school.phone} ${tel}`}
        </p>
        {school.niveles.length > 0 && (
          <ul aria-label={t.school.levels}>
            {school.niveles.map(({ nivel, uni_act }) => (
              <li key={nivel}>
                {levelLabel(t, nivel)}{' '}
                <abbr title={`${uni_act} ${t.school.units}`} className="card-school__units">
                  {uni_act} u.
                </abbr>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card-school__actions">
        {tel && <a href={`tel:${tel}`}>{t.school.call}</a>}
        <a href={directionsUrl(school.lat, school.long)} target="_blank" rel="noopener">
          {t.school.directions}
        </a>
        <a href={moreInfo(school.codigo, language)} target="_blank" rel="noopener">
          {t.school.record}
        </a>
        {mapRoute && <Link to={mapRoute}>{t.school.map}</Link>}
      </div>
    </li>
  );
}
