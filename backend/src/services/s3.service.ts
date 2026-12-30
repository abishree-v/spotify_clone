import {
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { randomUUID } from "node:crypto";

import {
    s3Client,
    S3_BUCKET_NAME
} from "../config/s3";

const PRESIGNED_URL_EXPIRY = 900; // 15 minutes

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