import dotenv from "dotenv";
import { MongoMemoryServer } from "mongodb-memory-server";
import { app } from "./app.js";
import { connectDB } from "./config/db.js";
import { ensureDemoData } from "./utils/demoData.js";

dotenv.config();

const port = process.env.PORT || 5001;
const mongo = await MongoMemoryServer.create({
  instance: {
    dbName: "sales_tracking_dev"
  }
});

process.env.MONGODB_URI = mongo.getUri();
process.env.JWT_SECRET = process.env.JWT_SECRET || "dev-local-secret";
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
process.env.CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

await connectDB();
const credentials = await ensureDemoData();

const server = app.listen(port, () => {
  console.log(`Sales Tracking API running on port ${port}`);
  console.log(`Memory MongoDB: ${process.env.MONGODB_URI}`);
  console.log(`Admin login: ${credentials.adminEmployeeId} / ${credentials.adminPassword}`);
  console.log(`Salesman login: ${credentials.demoSalesmanEmployeeId} / ${credentials.demoSalesmanPassword}`);
});

const shutdown = async () => {
  server.close(async () => {
    await mongo.stop();
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
