/**
 * Asset Service — Mock Implementation
 *
 * Returns Promise-based mock data for available assets.
 * To connect to the real backend, replace each function body with a fetch()
 * call to the corresponding endpoint.
 *
 * Real API base: /api/assets
 * Auth:          Bearer token in Authorization header
 */

import type { Asset } from "@/types";
import assetsData from "@/data/assets.json";

const MOCK_DELAY_MS = 200;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const assetService = {
  /**
   * Fetches the list of all supported assets.
   *
   * Mock: returns assets.json.
   * Real: GET /api/assets
   */
  getAll: async (): Promise<Asset[]> => {
    await delay(MOCK_DELAY_MS);
    return assetsData as Asset[];
  },

  /**
   * Fetches a single asset by ID.
   *
   * Mock: finds from the local dataset.
   * Real: GET /api/assets/:id
   */
  getById: async (id: string): Promise<Asset | null> => {
    await delay(MOCK_DELAY_MS);
    return (assetsData as Asset[]).find((a) => a.id === id) ?? null;
  },
};
