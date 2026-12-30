import {
    PutObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    DeleteObjectCommand
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { randomUUID } from "node:crypto";

import {
    s3Client,
    S3_BUCKET_NAME
} from "../config/s3";

const PRESIGNED_URL_EXPIRY = 900; // 15 minutes

export class AudioNotFoundError extends Error {
    readonly statusCode = 404;

    constructor() {
        super("Audio not found for this song.");
        this.name = "AudioNotFoundError";
    }
}

const isMissingS3ObjectError = (error: unknown): boolean => {
    if (!(error instanceof Error)) {
        return false;
    }

    const s3Error = error as Error & {
        Code?: string;
    };

    return (
        error.name === "NoSuchKey" ||
        error.name === "NotFound" ||
        s3Error.Code === "NoSuchKey" ||
        s3Error.Code === "NotFound"
    );
};

export const uploadSongAudio = async (
    songId: number,
    file: Express.Multer.File
): Promise<string> => {

    const s3Key = `songs/${songId}/${randomUUID()}.mp3`;

    await s3Client.send(
        new PutObjectCommand({
            Bucket: S3_BUCKET_NAME,
            Key: s3Key,
            Body: file.buffer,
            ContentType: "audio/mpeg"
        })
    );

    return s3Key;
};

export const generateSongAudioUrl = async (
    s3Key: string
): Promise<string> => {
    try {
        await s3Client.send(
            new HeadObjectCommand({
                Bucket: S3_BUCKET_NAME,
                Key: s3Key
            })
        );
    } catch (error) {
        if (isMissingS3ObjectError(error)) {
            throw new AudioNotFoundError();
        }

        throw error;
    }

    const command = new GetObjectCommand({
        Bucket: S3_BUCKET_NAME,
        Key: s3Key
    });

    return getSignedUrl(
        s3Client,
        command,
        { expiresIn: PRESIGNED_URL_EXPIRY }
    );
};

export const deleteSongAudio = async (
    s3Key: string
): Promise<void> => {

    await s3Client.send(
        new DeleteObjectCommand({
            Bucket: S3_BUCKET_NAME,
            Key: s3Key
        })
    );
};