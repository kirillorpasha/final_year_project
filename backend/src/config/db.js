const mongoose = require("mongoose");
const env = require("./env");

const connect = async () => {
  const conn = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

const disconnect = async () => {
  await mongoose.disconnect();
};

module.exports = { connect, disconnect };
