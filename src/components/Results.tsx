import { Fragment, useState } from 'react';
import { useLanguage } from '../i18n/language';
import { SchoolResult } from '../types/types';
import noResults from '../assets/icons/no_results.svg';
import { Banner } from './Banner';
import { CardSchool } from './card/CardSchool';
import './Results.css';

const PAGE_SIZE = 10;
// On phones the banner goes inside the list, after this many schools
const BANNER_AFTER = 2;

interface ResultsHeadProps {
  schools: SchoolResult[] | null;
  filtersSummary: string;
  filtersOpen: boolean;
  onToggleFilters: () => void;
}

export function ResultsHead({
  schools,
  filtersSummary,
  filtersOpen,
  onToggleFilters,
}: ResultsHeadProps) {
  const { t } = useLanguage();
  // useGrouping: Spanish leaves four-digit numbers without a separator by default
  const total = schools?.length.toLocaleString(t.locale, { useGrouping: true });

  return (
    <div className="results-head" id="results-head">
      <h2 aria-live="polite">
        {schools
          ? `${total} ${schools.length === 1 ? t.results.one : t.results.many}`
          : t.results.title}
        {!!schools?.length && <span className="results-head__order">{t.results.order}</span>}
      </h2>
      <button
        type="button"
        className="results-head__toggle"
        aria-expanded={filtersOpen}
        aria-controls="filters"
        onClick={onToggleFilters}
      >
        {filtersOpen ? t.filters.close : t.filters.open}
      </button>
      {!filtersOpen && <p>{filtersSummary}</p>}
    </div>
  );
}

interface ResultsProps {
  schools: SchoolResult[] | null;
  emptyMessage: string;
  isLoading: boolean;
  onRetry?: () => void; // only when the data could not be loaded
}

export function Results({ schools, emptyMessage, isLoading, onRetry }: ResultsProps) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(PAGE_SIZE);

  // go back to the first schools when the results change
  const [prevSchools, setPrevSchools] = useState(schools);
  if (schools !== prevSchools) {
    setPrevSchools(schools);
    setVisible(PAGE_SIZE);
  }

  if (!schools?.length) {
    return (
      <div className={`results results--empty${isLoading ? ' results--loading' : ''}`}>
        <img src={noResults} alt="" width="52" height="52" />
        <p role={onRetry && 'alert'}>{emptyMessage}</p>
        {onRetry && (
          <button type="button" className="primary-btn" onClick={onRetry}>
            {t.load.retry}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="results">
      <ul>
        {schools.slice(0, visible).map((school, i) => (
          <Fragment key={school.codigo}>
            <CardSchool school={school} />
            {i === Math.min(BANNER_AFTER, schools.length) - 1 && (
              <li className="results__banner">
                <Banner />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
      {visible < schools.length && (
        <div className="results__more">
          <button
            type="button"
            className="primary-btn"
            onClick={() => setVisible(visible + PAGE_SIZE)}
          >
            {t.results.more}
          </button>
        </div>
      )}
    </div>
  );
}
