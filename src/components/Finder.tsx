import Slider from 'rc-slider';
import 'rc-slider/assets/index.css';
import { FilterType, FinderProps } from '../types/types';
import {
  CENTER_TYPE_OPTIONS,
  DAY_TYPE_OPTIONS,
  EDUCATION_OPTIONS,
  PROVINCE_OPTIONS,
  REGIMEN_OPTIONS,
} from '../helpers/labels.helper';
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
  const isDistance = filterType === FilterType.Distance;
  const limitTitle = isDistance ? 'Distancia máxima' : 'Tiempo máximo';

  return (
    <aside id="filters" className={isOpen ? 'finder finder--open' : 'finder'} aria-label="Filtros">
      <h2>Filtros</h2>

      <FilterGroup
        title="Nivel educativo"
        options={EDUCATION_OPTIONS}
        selected={educationTypes}
        onToggle={setEducationTypes}
      />
      <FilterGroup
        title="Titularidad"
        options={REGIMEN_OPTIONS}
        selected={regimenTypes}
        onToggle={setRegimenTypes}
      />
      <FilterGroup
        title="Jornada"
        options={DAY_TYPE_OPTIONS}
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
            text="Por distancia"
            value={FilterType.Distance}
            selected={isDistance}
            setSelected={setFilterType}
          />
          <Btn
            text="Por tiempo"
            value={FilterType.Time}
            selected={!isDistance}
            setSelected={setFilterType}
          />
        </div>
      </div>

      <FilterGroup
        title="Provincia"
        options={PROVINCE_OPTIONS}
        selected={provinces}
        onToggle={setProvinces}
      />
      <FilterGroup
        title="Tipo de centro"
        options={CENTER_TYPE_OPTIONS}
        selected={centerTypes}
        onToggle={setCenterTypes}
      />

      <button type="button" className="primary-btn finder__close" onClick={onClose}>
        Ver los centros
      </button>
      <div className="finder__banner">
        <Banner />
      </div>
    </aside>
  );
}
