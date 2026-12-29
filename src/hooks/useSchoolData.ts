import { useEffect, useState } from 'react';
import { loadSchools, loadTravelTimes } from '../helpers/data.helper';
import type { School, ToZipCodeDistTime } from '../types/types';

interface ZipCodeTimes {
  zipCode: number;
  times: ToZipCodeDistTime[];
}

// Downloads the schools once and the travel times of each zip code. While a new zip code is
// loading, "loaded" is still the previous one: compare its zipCode before using the times.
export function useSchoolData(zipCode: number, enabled: boolean) {
  const [schools, setSchools] = useState<School[] | null>(null);
  const [loaded, setLoaded] = useState<ZipCodeTimes | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let isCurrent = true;

    // Both at the same time; the schools are kept, so they are only downloaded once
    Promise.all([loadSchools(), loadTravelTimes(zipCode)]).then(
      ([newSchools, times]) => {
        if (!isCurrent) return;
        setSchools(newSchools);
        setLoaded({ zipCode, times });
      },
      () => isCurrent && setHasFailed(true),
    );

    return () => {
      isCurrent = false;
      setHasFailed(false); // the error belongs to the request that ends here
    };
  }, [zipCode, enabled, attempt]);

  return {
    schools,
    loaded,
    hasFailed,
    retry: () => setAttempt(attempt + 1),
  };
}
