const axios = require("axios");
const env = require("../config/env");

const client = axios.create({
  baseURL: env.pythonServiceUrl,
  timeout: 120_000, // Model inference + data download can take up to 2 min on first run
  headers: { "Content-Type": "application/json" },
});

/**
 * Request a recommendation from the Python ML service.
 *
 * @param {object} params
 * @param {string} params.symbol   - Ticker symbol e.g. "AAPL"
 * @param {string} params.assetName
 * @param {number} [params.horizonDays=5]
 * @returns {Promise<object>} Full prediction payload
 */
const getPrediction = async ({ symbol, assetName, horizonDays = 5 }) => {
  const response = await client.post("/predict", {
    symbol,
    asset_name: assetName,
    horizon_days: horizonDays,
  });
  return response.data;
};

/**
 * Trigger model training on the Python service.
 * Returns training metrics + model metadata.
 */
const triggerTraining = async () => {
  const response = await client.post("/train", {});
  return response.data;
};

/**
 * Fetch the current model info from the Python service.
 */
const getModelInfo = async () => {
  const response = await client.get("/model/info");
  return response.data;
};

/**
 * Fetch evaluation summary from the Python service.
 */
const getEvaluationSummary = async () => {
  const response = await client.get("/evaluation/summary");
  return response.data;
};

/**
 * Health-check the Python service.
 */
const checkHealth = async () => {
  const response = await client.get("/health");
  return response.data;
};

/**
 * Fetch latest closing prices for a batch of symbols.
 * @param {string[]} symbols  e.g. ["AAPL", "TSLA"]
 * @returns {Promise<Record<string,number|null>>}
 */
const getBatchPrices = async (symbols) => {
  const response = await client.get("/prices", {
    params: { symbols: symbols.join(",") },
  });
  return response.data;
};

module.exports = {
  getPrediction,
  triggerTraining,
  getModelInfo,
  getEvaluationSummary,
  checkHealth,
  getBatchPrices,
};
