import { Header } from './components/Header.tsx';
import { Finder } from './components/Finder.tsx';
import { Hero } from './components/Hero.tsx';
import { Results, ResultsHead } from './components/Results.tsx';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  SchoolRegimenType,
  SchoolEducationType,
  SchoolDayType,
  SchoolCenterType,
  Province,
  FilterType,
  SchoolResult,
} from './types/types.ts';
import {
  filterSchools,
  sortSchoolsByTime,
  populateSchoolsByZipCodeWithTimeAndDist,
  filterSchoolsByTimeOrDistance,
  getMaxDistance,
  getMaxTime,
} from './helpers/school.helper.ts';
import { hasTravelTimes } from './helpers/data.helper.ts';
import { describeFilters } from './helpers/labels.helper.ts';
import { useLanguage } from './i18n/language.ts';
import { useSchoolData } from './hooks/useSchoolData.ts';
import { LoadBoundary } from './components/LoadBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Routes, Route, useLocation } from 'react-router-dom';
import { About } from './components/About';

import './App.css';

// The map library is large, so it is downloaded only when the map is opened
const Map = lazy(() => import('./components/Map').then((module) => ({ default: module.Map })));

function makeToggleHandler<T>(setter: (updater: (prev: T[]) => T[]) => void, fallback: T[]) {
  return (value: T) =>
    setter((prev) => {
      const next = prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value];
      return next.length === 0 ? fallback : next;
    });
}

function App() {
  const { t } = useLanguage();

  const { pathname } = useLocation();

  // last search done, which may be from a previous zip code
  const [results, setResults] = useState<{ zipCode: number; schools: SchoolResult[] } | null>(null);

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

  const isValidZipCode = zipCode.toString().length > 3 && zipCode.toString().length < 6;
  const isKnownZipCode = hasTravelTimes(zipCode);
  const {
    schools: allSchools,
    loaded,
    hasFailed,
    retry,
  } = useSchoolData(zipCode, pathname === '/' && isKnownZipCode);

  // prepare max time and max distance
  const { maxTime, maxDistance } = useMemo(() => {
    const times = loaded?.times ?? null;
    return { maxTime: getMaxTime(times), maxDistance: getMaxDistance(times) };
  }, [loaded]);

  // prepare filter value: reset it to the max when the max or the filter type changes
  const filterMax = filterType === FilterType.Time ? maxTime : maxDistance;
  const filterKey = `${filterType}|${maxTime}|${maxDistance}`;
  const [filterValue, setFilterValue] = useState(filterMax);
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setFilterValue(filterMax);
  }

  // Filter schools with debounce of 500ms
  useEffect(() => {
    if (!allSchools || loaded?.zipCode !== zipCode) return;

    const filterData = setTimeout(() => {
      const filteredSchools = filterSchools(
        allSchools,
        regimenTypes,
        educationTypes,
        dayTypes,
        provinces,
        centerTypes,
      );

      const schoolsWithTimesAndDist = populateSchoolsByZipCodeWithTimeAndDist(
        filteredSchools,
        loaded.times,
        zipCode,
      );

      const filteredByTimeOrDist = filterSchoolsByTimeOrDistance(
        schoolsWithTimesAndDist,
        filterType,
        filterValue,
      );

      const sortedSchools = sortSchoolsByTime(filteredByTimeOrDist);

      setResults({ zipCode, schools: sortedSchools });
    }, 500);

    return () => clearTimeout(filterData);
  }, [
    allSchools,
    loaded,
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

  // null while there is no complete zip code or the search is still pending
  let schools: SchoolResult[] | null = null;
  let emptyMessage = t.results.searching;
  if (!isValidZipCode) {
    emptyMessage = t.results.incompleteZipCode;
  } else if (!isKnownZipCode) {
    schools = [];
    emptyMessage = t.results.unknownZipCode;
  } else if (hasFailed) {
    emptyMessage = t.load.failed;
  } else if (results?.zipCode === zipCode) {
    schools = results.schools;
    emptyMessage = t.results.empty;
  }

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
                    filtersSummary={describeFilters(t, regimenTypes, educationTypes, provinces)}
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
                  <Results
                    schools={schools}
                    emptyMessage={emptyMessage}
                    isLoading={isKnownZipCode && !hasFailed && !schools}
                    onRetry={hasFailed ? retry : undefined}
                  />
                </div>
              </>
            }
          />
          <Route path="/acerca-de" element={<About />} />
          <Route
            path="/mapa"
            element={
              <LoadBoundary
                fallback={
                  <div className="load-error" role="alert">
                    <p>{t.load.failed}</p>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => window.location.reload()}
                    >
                      {t.load.retry}
                    </button>
                  </div>
                }
              >
                <Suspense>
                  <Map />
                </Suspense>
              </LoadBoundary>
            }
          />
          <Route path="*" element={<h1 className="not-found">{t.notFound}</h1>} />
        </Routes>
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}

export default App;
