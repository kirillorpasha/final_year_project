// Set environment variables before any module that requires them is loaded.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_that_is_long_enough_32chars";
process.env.PYTHON_SERVICE_URL = "http://localhost:8000";
// MONGO_URI is set per-test inside beforeAll using mongodb-memory-server.
