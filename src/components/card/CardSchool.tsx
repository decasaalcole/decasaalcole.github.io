import { moreInfo } from '../../helpers/school.helper';
import {
  levelLabel,
  regimenLabel,
  schoolAddress,
  schoolSchedule,
  toReadableName,
} from '../../helpers/labels.helper';
import { School } from '../../types/types';
import './CardSchool.css';

export function CardSchool({ school }: { school: School }) {
  const tel = school.tel?.trim();
  const levels = school.niveles?.filter(({ uni_act }) => uni_act && uni_act !== '0') ?? [];

  return (
    <li className="card-school">
      <div className="card-school__time">
        <strong>
          {school.time}
          <span> min</span>
        </strong>
        <span>{school.dist === 0 ? 'En tu código postal' : `${school.dist} km`}</span>
      </div>

      <div className="card-school__info">
        <h3>{toReadableName(school.denGenEs)}</h3>
        <p className="card-school__type">
          <span className="card-school__regimen" data-regimen={school.reg}>
            {regimenLabel(school.reg)}
          </span>
          {school.cra && <span>Rural agrupado (CRA)</span>}
          {school.caes && <span>Singular (CAES)</span>}
        </p>
        <p>{schoolAddress(school)}</p>
        <p className="card-school__detail">{schoolSchedule(school)}</p>
        <p className="card-school__detail">
          Código {school.codigo}
          {tel && ` · Tel. ${tel}`}
        </p>
        {levels.length > 0 && (
          <ul aria-label="Niveles">
            {levels.map(({ nivel, uni_act }) => (
              <li key={nivel}>
                {levelLabel(nivel)}{' '}
                <abbr title={`${uni_act} unidades`} className="card-school__units">
                  {uni_act} u.
                </abbr>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card-school__actions">
        {tel && <a href={`tel:${tel}`}>Llamar</a>}
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${school.lat},${school.long}`}
          target="_blank"
          rel="noopener"
        >
          Cómo ir
        </a>
        <a href={moreInfo(school.codigo)} target="_blank" rel="noopener">
          Ver ficha
        </a>
      </div>
    </li>
  );
}
