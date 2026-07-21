import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockDashboardData } from '../data/mockPlatform';
import type { DashboardData } from '../types';
import { getDashboardData } from './platformApi';

describe('getDashboardData', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('returns mock data when no API URL is configured', async () => {
    vi.stubEnv('VITE_PLATFORM_API_URL', '');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await expect(getDashboardData()).resolves.toBe(mockDashboardData);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fetches configured API data when a valid API URL is available', async () => {
    vi.stubEnv('VITE_PLATFORM_API_URL', 'https://platform.example.test/api');
    const apiData: DashboardData = {
      ...mockDashboardData,
      metadata: {
        ...mockDashboardData.metadata,
        platformName: 'Live THOS Platform',
      },
    };
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(apiData), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(getDashboardData()).resolves.toEqual(apiData);
    expect(fetchMock).toHaveBeenCalledWith('https://platform.example.test/api/dashboard', {
      headers: { Accept: 'application/json' },
    });
  });

  it('falls back to mock data when the configured API responds with an error', async () => {
    vi.stubEnv('VITE_PLATFORM_API_URL', 'https://platform.example.test/api');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 503 }));

    await expect(getDashboardData()).resolves.toBe(mockDashboardData);
  });

  it('falls back to mock data when the configured API returns malformed data', async () => {
    vi.stubEnv('VITE_PLATFORM_API_URL', 'https://platform.example.test/api');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ metrics: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(getDashboardData()).resolves.toBe(mockDashboardData);
  });
});
