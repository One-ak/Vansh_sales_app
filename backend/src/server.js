import dotenv from "dotenv";
import { app } from "./app.js";
import { connectDB } from "./config/db.js";

dotenv.config();

const port = process.env.PORT || 5001;

const startServer = async () => {
  await connectDB();

  const server = app.listen(port, () => {
    console.log(`Sales Tracking API running on port ${port}`);
  });

  process.on("SIGTERM", () => {
    server.close(() => process.exit(0));
  });
};

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
