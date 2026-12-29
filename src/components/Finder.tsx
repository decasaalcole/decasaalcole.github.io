import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { FilterType, FinderProps } from '../types/types';
import { toOptions } from '../helpers/labels.helper';
import { useLanguage } from '../i18n/language';
import { Banner } from './Banner';
import { Btn } from './btns/Btn';
import { FilterGroup } from './FilterGroup';
import './Finder.css';

export function Finder({
  regimenTypes,
  setRegimenTypes,
  educationTypes,
  setEducationTypes,
  dayTypes,
  setDayTypes,
  provinces,
  setProvinces,
  centerTypes,
  setCenterTypes,
  filterType,
  setFilterType,
  filterValue,
  setFilterValue,
  maxTime,
  maxDistance,
  isOpen,
  onClose,
}: FinderProps) {
  const { t } = useLanguage();
  const isDistance = filterType === FilterType.Distance;
  const limitTitle = isDistance ? t.filters.maxDistance : t.filters.maxTime;

  return (
    <aside
      id="filters"
      className={isOpen ? 'finder finder--open' : 'finder'}
      aria-label={t.filters.title}
    >
      <h2>{t.filters.title}</h2>

      <FilterGroup
        title={t.filters.education}
        options={toOptions(t.education)}
        selected={educationTypes}
        onToggle={setEducationTypes}
      />
      <FilterGroup
        title={t.filters.regimen}
        options={toOptions(t.regimen)}
        selected={regimenTypes}
        onToggle={setRegimenTypes}
      />
      <FilterGroup
        title={t.filters.dayType}
        options={toOptions(t.dayType)}
        selected={dayTypes}
        onToggle={setDayTypes}
      />

      <div className="limit" role="group" aria-label={limitTitle}>
        <div className="limit__title">
          <h3>{limitTitle}</h3>
          <span>
            {filterValue} {isDistance ? 'km' : 'min'}
          </span>
        </div>
        <Slider
          min={0}
          max={isDistance ? maxDistance : maxTime}
          value={filterValue}
          onChange={setFilterValue}
          ariaLabelForHandle={limitTitle}
        />
        <div className="filter-group__options">
          <Btn
            text={t.filters.byDistance}
            value={FilterType.Distance}
            selected={isDistance}
            setSelected={setFilterType}
          />
          <Btn
            text={t.filters.byTime}
            value={FilterType.Time}
            selected={!isDistance}
            setSelected={setFilterType}
          />
        </div>
      </div>

      <FilterGroup
        title={t.filters.province}
        options={toOptions(t.province)}
        selected={provinces}
        onToggle={setProvinces}
      />
      <FilterGroup
        title={t.filters.centerType}
        options={toOptions(t.centerType)}
        selected={centerTypes}
        onToggle={setCenterTypes}
      />

      <button type="button" className="primary-btn finder__close" onClick={onClose}>
        {t.filters.apply}
      </button>
      <div className="finder__banner">
        <Banner />
      </div>
    </aside>
  );
}
