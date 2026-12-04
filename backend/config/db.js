const mongoose = require("mongoose");
const dns = require("node:dns");

async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is required to start the API.");
  }

  try {
    dns.setServers(["8.8.8.8"]);
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB");
  } catch (error) {
    throw new Error(`Could not connect to MongoDB: ${error.message}`);
  }
}

module.exports = connectDB;
