/**
 * ------------------------------------------------------------------
 * HEALTH SERVICE
 * ------------------------------------------------------------------
 * Provides service health metadata.
 */

export const healthService = {
  check: async () => {
    return {
      status: "ok",
      service: "e-wallet-system",
      timestamp: new Date().toISOString(),
    };
  },
};
