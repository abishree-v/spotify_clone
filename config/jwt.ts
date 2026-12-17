import jwt from "jsonwebtoken";
import type { UserRole } from "../types/auth";

export const getJwtSecret = (): string => {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("JWT_SECRET must be set to a value of at least 32 characters");
    }

    return secret;
};

export const createAccessToken = (userId: string, role: UserRole): string =>
    jwt.sign(
        { role },
        getJwtSecret(),
        {
            algorithm: "HS256",
            expiresIn: "1h",
            subject: userId
        }
    );

//- jwt.sign() – Creates a JWT token.
//jwt.verify() – Verifies a JWT token.