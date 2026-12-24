import type { NextFunction, Request, Response } from "express";
import { sendError, sendSuccess } from "../utils/response.utils";
import {
    getUserById,
    loginUser,
    registerUser
} from "../services/auth.service";

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = await registerUser(req.body);
        sendSuccess(res, {
            statusCode: 201,
            message: "Account created successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = await loginUser(req.body);
        sendSuccess(res, {
            statusCode: 200,
            message: "Login successful",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const currentUser = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    if (!req.user) {
        sendError(res, {
            statusCode: 401,
            message: "Authentication required"
        });
        return;
    }

    try {
        const user = await getUserById(req.user.id);
        sendSuccess(res, {
            statusCode: 200,
            message: "Authenticated user",
            data: user
        });
    } catch (error) {
        next(error);
    }
};


//Receives requests and sends responses.