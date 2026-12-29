import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();
const answer = (data: unknown) => ({ ok: true, json: async () => data });

// A new copy of the module in each test, because it keeps the downloaded schools
let helper: typeof import('./data.helper');

beforeEach(async () => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('document', { baseURI: 'https://example.com/' });
  vi.resetModules();
  helper = await import('./data.helper');
});

afterEach(() => vi.unstubAllGlobals());

it('knows which zip codes have travel times', () => {
  expect(helper.hasTravelTimes(46113)).toBe(true);
  expect(helper.hasTravelTimes(3001)).toBe(true); // 03001
  expect(helper.hasTravelTimes(28001)).toBe(false);
});

it('downloads the travel times of one zip code and turns them into numbers', async () => {
  fetchMock.mockResolvedValue(answer(['3002,1.5,4']));
  expect(await helper.loadTravelTimes(3001)).toEqual([{ zcTo: 3002, dist: 1.5, time: 4 }]);
  expect(fetchMock).toHaveBeenCalledWith('https://example.com/data/times/3001.json');
});

it('downloads the schools only once', async () => {
  fetchMock.mockResolvedValue(answer([]));
  await helper.loadSchools();
  await helper.loadSchools();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('downloads the schools again after a failure', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 500 });
  await expect(helper.loadSchools()).rejects.toThrow('500');
  fetchMock.mockResolvedValueOnce(answer([]));
  expect(await helper.loadSchools()).toEqual([]);
});
