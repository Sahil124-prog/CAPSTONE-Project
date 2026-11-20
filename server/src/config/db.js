import pg from "pg";

const pool = new pg.Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || "ayulink",
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME || "ayulink",
      }
);

export default pool;
