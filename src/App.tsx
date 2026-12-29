import { Header } from './components/Header.tsx';
import { Finder } from './components/Finder.tsx';
import { Hero } from './components/Hero.tsx';
import { Results, ResultsHead } from './components/Results.tsx';
import { useEffect, useMemo, useState } from 'react';
import {
  SchoolRegimenType,
  SchoolEducationType,
  School,
  SchoolDayType,
  SchoolCenterType,
  Province,
  rawSchool,
  FilterType,
} from './types/types.ts';
import baseSchools from './assets/data/schools.json';
import craSchools from './assets/data/schools_cra.json';
import travelTimes from './assets/data/travel_times.json';
import {
  filterSchools,
  prepareSchools,
  getZipCodeTimes,
  sortSchoolsByTime,
  populateSchoolsByZipCodeWithTimeAndDist,
  filterSchoolsByTimeOrDistance,
  getMaxDistance,
  getMaxTime,
} from './helpers/school.helper.ts';
import { describeFilters } from './helpers/labels.helper.ts';
import { Footer } from './components/Footer.tsx';
import { Routes, Route, useLocation } from 'react-router-dom';
import { About } from './components/About';
import { Map } from './components/Map';

import './App.css';

function makeToggleHandler<T>(setter: (updater: (prev: T[]) => T[]) => void, fallback: T[]) {
  return (value: T) =>
    setter((prev) => {
      const next = prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value];
      return next.length === 0 ? fallback : next;
    });
}

// Prepare schools data
const rawSchools = prepareSchools(baseSchools as unknown as rawSchool[], craSchools as string[]);

function App() {
  // schools: null while there is no complete zip code or the search is still pending
  const [schools, setSchools] = useState<School[] | null>(null);

  // filters panel, only collapsible on phones
  const [filtersOpen, setFiltersOpen] = useState(false);

  // filters
  const [zipCode, setZipCode] = useState(46113);
  const [regimenTypes, setRegimenTypes] = useState([SchoolRegimenType.Public]);
  const [educationTypes, setEducationTypes] = useState([
    SchoolEducationType.Infantil1,
    SchoolEducationType.Infantil2,
    SchoolEducationType.Primaria,
  ]);
  const [centerTypes, setCenterTypes] = useState([SchoolCenterType.ORD]);
  const [dayTypes, setDayTypes] = useState([SchoolDayType.Continue, SchoolDayType.Splitted]);
  const [provinces, setProvinces] = useState([
    Province.Castellon,
    Province.Valencia,
    Province.Alicante,
  ]);
  const [filterType, setFilterType] = useState(FilterType.Distance);

  // prepare max time and max distance
  const { maxTime, maxDistance } = useMemo(() => {
    const zipCodeTimes = getZipCodeTimes(travelTimes as Record<string, string[]>, zipCode);
    return { maxTime: getMaxTime(zipCodeTimes), maxDistance: getMaxDistance(zipCodeTimes) };
  }, [zipCode]);

  // prepare filter value: reset it to the max when the max or the filter type changes
  const filterMax = filterType === FilterType.Time ? maxTime : maxDistance;
  const filterKey = `${filterType}|${maxTime}|${maxDistance}`;
  const [filterValue, setFilterValue] = useState(filterMax);
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setFilterValue(filterMax);
  }

  // clear results as soon as the zip code becomes invalid
  const isValidZipCode = zipCode.toString().length > 3 && zipCode.toString().length < 6;
  if (!isValidZipCode && schools) {
    setSchools(null);
  }

  // Filter schools with debounce of 500ms
  useEffect(() => {
    if (!isValidZipCode) return;

    const filterData = setTimeout(() => {
      const zipCodeTimes = getZipCodeTimes(travelTimes as Record<string, string[]>, zipCode);

      if (!zipCodeTimes) {
        setSchools([]);
        return;
      }

      const filteredSchools = filterSchools(
        rawSchools,
        regimenTypes,
        educationTypes,
        dayTypes,
        provinces,
        centerTypes,
      );

      const schoolsWithTimesAndDist = populateSchoolsByZipCodeWithTimeAndDist(
        filteredSchools,
        zipCodeTimes,
        zipCode,
      );

      const filteredByTimeOrDist = filterSchoolsByTimeOrDistance(
        schoolsWithTimesAndDist,
        filterType,
        filterValue,
      );

      const sortedSchools = sortSchoolsByTime(filteredByTimeOrDist);

      setSchools(sortedSchools);
    }, 500);

    return () => clearTimeout(filterData);
  }, [
    isValidZipCode,
    regimenTypes,
    zipCode,
    educationTypes,
    dayTypes,
    provinces,
    centerTypes,
    filterType,
    filterValue,
  ]);

  const handleRegimenTypeChange = makeToggleHandler(setRegimenTypes, [
    SchoolRegimenType.Public,
    SchoolRegimenType.Private,
    SchoolRegimenType.PrivateConc,
  ]);
  const handleEducationTypeChange = makeToggleHandler(setEducationTypes, [
    SchoolEducationType.Primaria,
  ]);
  const handleDayTypesChange = makeToggleHandler(setDayTypes, [
    SchoolDayType.Continue,
    SchoolDayType.Splitted,
  ]);
  const handleCenterTypeChange = makeToggleHandler(setCenterTypes, [SchoolCenterType.ORD]);
  const handleProvinceChange = makeToggleHandler(setProvinces, [
    Province.Castellon,
    Province.Valencia,
    Province.Alicante,
  ]);
  const handleFilterValueChange = (value: number | number[]) =>
    setFilterValue(Array.isArray(value) ? value[0] : value);

  const closeFilters = () => {
    setFiltersOpen(false);
    document.getElementById('results-head')?.scrollIntoView();
  };

  let emptyMessage = 'Buscando centros…';
  if (!isValidZipCode) {
    emptyMessage = 'Escribe las cinco cifras de tu código postal para ver los centros.';
  } else if (schools && !(zipCode in travelTimes)) {
    emptyMessage =
      'No tenemos tiempos de viaje para este código postal. Comprueba que es de la Comunitat Valenciana.';
  } else if (schools) {
    emptyMessage = 'No hay centros con estos filtros. Prueba a ampliar la distancia o los niveles.';
  }

  const { pathname } = useLocation();
  const isMapRoute = pathname === '/mapa';
  const hideFooter = isMapRoute && window.innerWidth < 700;

  return (
    <div className="app">
      <Header />
      <main className={isMapRoute ? 'page page--map' : 'page'}>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero zipCode={zipCode} setZipCode={setZipCode} />
                <div className="search">
                  <ResultsHead
                    schools={schools}
                    filtersSummary={describeFilters(regimenTypes, educationTypes, provinces)}
                    filtersOpen={filtersOpen}
                    onToggleFilters={() => setFiltersOpen(!filtersOpen)}
                  />
                  <Finder
                    regimenTypes={regimenTypes}
                    setRegimenTypes={handleRegimenTypeChange}
                    educationTypes={educationTypes}
                    setEducationTypes={handleEducationTypeChange}
                    dayTypes={dayTypes}
                    setDayTypes={handleDayTypesChange}
                    provinces={provinces}
                    setProvinces={handleProvinceChange}
                    centerTypes={centerTypes}
                    setCenterTypes={handleCenterTypeChange}
                    filterType={filterType}
                    setFilterType={setFilterType}
                    filterValue={filterValue}
                    setFilterValue={handleFilterValueChange}
                    maxTime={maxTime}
                    maxDistance={maxDistance}
                    isOpen={filtersOpen}
                    onClose={closeFilters}
                  />
                  <Results schools={schools} emptyMessage={emptyMessage} />
                </div>
              </>
            }
          />
          <Route path="/acerca-de" element={<About />} />
          <Route path="/mapa" element={<Map />} />
          <Route path="*" element={<h1 className="not-found">No encontramos esta página</h1>} />
        </Routes>
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}

export default App;
