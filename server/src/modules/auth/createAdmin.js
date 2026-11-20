
import pool from "../../config/db.js";
import bcrypt from "bcryptjs";

const createAdmin = async () => {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required"
    );
  }

  const existing = await pool.query(
    "SELECT id FROM admin_users WHERE email = $1",
    [email]
  );

  if (existing.rows.length > 0) {
    console.log("Admin already exists.");
    return;
  }

  const hash = await bcrypt.hash(password, 12);

  await pool.query(
    `INSERT INTO admin_users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')`,
    [name, email, hash]
  );

  console.log("Initial admin account created.");
};

createAdmin()
  .catch((error) => {
    console.error("Admin initialization failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
