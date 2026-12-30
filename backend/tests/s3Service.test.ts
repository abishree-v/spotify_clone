import express from "express";
import request from "supertest";
import { s3Client } from "../src/config/s3";
import { errorHandler } from "../src/middleware/error.middleware";
import {
    AudioNotFoundError,
    generateSongAudioUrl
} from "../src/services/s3.service";

afterEach(() => {
    jest.restoreAllMocks();
});

test("reports a missing S3 object as audio not found", async () => {
    const missingObjectError = Object.assign(
        new Error("Not found"),
        { name: "NotFound" }
    );
    jest.spyOn(s3Client, "send").mockImplementation(
        () => Promise.reject(missingObjectError)
    );

    await expect(generateSongAudioUrl("songs/1/missing.mp3"))
        .rejects.toMatchObject({
            name: AudioNotFoundError.name,
            statusCode: 404,
            message: "Audio not found for this song."
        });
});

test("preserves other S3 errors instead of reporting audio not found", async () => {
    const accessDeniedError = Object.assign(
        new Error("Access denied"),
        { name: "AccessDenied" }
    );
    jest.spyOn(s3Client, "send").mockImplementation(
        () => Promise.reject(accessDeniedError)
    );

    await expect(generateSongAudioUrl("songs/1/audio.mp3"))
        .rejects.toBe(accessDeniedError);
});

test("returns a clear 404 response when audio is missing", async () => {
    const app = express();
    app.get("/audio", (_req, _res, next) => {
        next(new AudioNotFoundError());
    });
    app.use(errorHandler);

    const response = await request(app).get("/audio");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
        success: false,
        message: "Audio not found for this song."
    });
});
