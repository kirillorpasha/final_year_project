module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js"],
  setupFiles: ["./tests/setup.js"],
  forceExit: true,
  detectOpenHandles: true,
  testTimeout: 30000,
};
