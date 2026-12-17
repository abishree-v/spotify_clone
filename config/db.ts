import * as dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

export const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT)
});

// PG has both pool and client for connecting to the database.
// pool means we can have multiple connections to the database at the same time.
// client means we can have only one connection to the database at a time.