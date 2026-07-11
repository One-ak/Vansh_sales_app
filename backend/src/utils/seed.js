import dotenv from "dotenv";
import { connectDB } from "../config/db.js";
import { Team } from "../models/Team.js";
import { User } from "../models/User.js";

dotenv.config();

const seed = async () => {
  await connectDB();

  const adminEmployeeId = process.env.SEED_ADMIN_EMPLOYEE_ID || "ADMIN001";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";

  const defaultTeam = await Team.findOneAndUpdate(
    { code: "HQ" },
    { name: "Head Office", code: "HQ" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const existingAdmin = await User.findOne({ employeeId: adminEmployeeId });

  if (!existingAdmin) {
    await User.create({
      employeeId: adminEmployeeId,
      name: "System Admin",
      email: "admin@example.com",
      password: adminPassword,
      role: "admin",
      team: defaultTeam._id
    });
    console.log(`Seeded admin user ${adminEmployeeId} / ${adminPassword}`);
  } else {
    console.log(`Admin user ${adminEmployeeId} already exists`);
  }

  process.exit(0);
};

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
