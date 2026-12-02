require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const port = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required to start the API.");
  }

  await connectDB();
  app.listen(port, "0.0.0.0", () => {
    console.log(`TaskFlow API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("API startup failed:", error.message);
  process.exit(1);
});
