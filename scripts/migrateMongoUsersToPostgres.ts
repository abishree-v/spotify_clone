import mongoose from "mongoose";
import { pool } from "../config/db";
import { connectMongoDB } from "../config/mongodb";
import type { UserRole } from "../types/auth";

const isUserRole = (role: unknown): role is UserRole =>
    role === "user" || role === "admin";

const migrateMongoUsersToPostgres = async (): Promise<void> => {
    try {
        await connectMongoDB();
        const users = await mongoose.connection
            .collection("users")
            .find({})
            .toArray();
        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            for (const user of users) {
                const id = user._id.toString();
                if (
                    !/^[0-9a-f]{24}$/.test(id) ||
                    typeof user.displayName !== "string" ||
                    typeof user.email !== "string" ||
                    typeof user.passwordHash !== "string" ||
                    !isUserRole(user.role)
                ) {
                    throw new Error(`Cannot migrate malformed MongoDB user ${id}`);
                }

                await client.query(
                    `INSERT INTO users
                        (id, display_name, email, password_hash, role)
                     VALUES ($1, $2, $3, $4, $5)`,
                    [
                        id,
                        user.displayName,
                        user.email.toLowerCase(),
                        user.passwordHash,
                        user.role
                    ]
                );
            }

            await client.query("COMMIT");
            console.log(`Migrated ${users.length} user account(s) to PostgreSQL.`);
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    } finally {
        await Promise.all([pool.end(), mongoose.disconnect()]);
    }
};

migrateMongoUsersToPostgres().catch((error: unknown) => {
    console.error("User migration failed:", error);
    process.exitCode = 1;
});
