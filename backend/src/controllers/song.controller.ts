
import type { Request, Response, NextFunction } from "express";
import * as songService from "../services/song.service";
import { sendSuccess } from "../utils/response.utils";
import {
    searchSongQuerySchema,
    songDeleteQuerySchema
} from "../validation/song.validation";
import {
    uploadSongAudio,
    deleteSongAudio,
    generateSongAudioUrl
} from "../services/s3.service";
// CREATE
export const createSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const song = await songService.createSong(req.body);

        sendSuccess(res, {
            statusCode: 201,
            message: "Song created successfully",
            data: song
        });
    } catch (error) {
        next(error);
    }
};

// UPDATE
export const updateSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            next(new Error("Invalid song ID"));
            return;
        }

        const song = await songService.updateSong(id, req.body);

        sendSuccess(res, {
            statusCode: 200,
            message: "Song updated successfully",
            data: song
        });
    } catch (error) {
        next(error);
    }
};
export const searchSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = searchSongQuerySchema.safeParse(req.query);
        if (!result.success) {
            next(result.error);
            return;
        }

        const hasSearchFilters = Boolean(
            result.data.title || result.data.artist || result.data.album
        );
        const songs = await songService.searchSongs(result.data);

        sendSuccess(
            res,
            {
                statusCode: 200,
                message: hasSearchFilters
                    ? "Song search completed successfully"
                    : "Songs fetched successfully",
                data: songs
            }
        );
    } catch (error) {
        next(error);
    }
};

export const deleteSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = songDeleteQuerySchema.safeParse(req.query);
        if (!result.success) {
            next(result.error);
            return;
        }

        const song = await songService.deleteSongByTitleAndArtist(
            result.data.title,
            result.data.artist
        );

        sendSuccess(res, {
            statusCode: 200,
            message: "Song deleted successfully",
            data: song
        });
    } catch (error) {
        next(error);
    }
};

export const uploadSongAudioController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    let uploadedS3Key: string | null = null;

    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            next(new Error("Invalid song ID"));
            return;
        }

        if (!req.file) {
            next(new Error("Audio file is required"));
            return;
        }

        // Check that the song exists before uploading.
        const existingSong = await songService.getSongById(id);

        if (!existingSong) {
            next(new Error("Song not found"));
            return;
        }

        const oldS3Key = existingSong.s3_key;

        // Upload new audio.
        uploadedS3Key = await uploadSongAudio(id, req.file);

        // Update database with new S3 key.
        const song = await songService.updateSongAudioKey(
            id,
            uploadedS3Key
        );

        // Database update succeeded. Do not delete the new object
        // if subsequent old-object cleanup fails.
        uploadedS3Key = null;

        // Remove the previous audio object, if one exists.
        if (oldS3Key && oldS3Key !== song.s3_key) {
            try {
                await deleteSongAudio(oldS3Key);
            } catch (cleanupError) {
                console.error(
                    "Failed to delete previous S3 audio object:",
                    cleanupError
                );
            }
        }

        sendSuccess(res, {
            statusCode: 200,
            message: "Song audio uploaded successfully",
            data: song
        });

    } catch (error) {
        if (uploadedS3Key) {
            try {
                await deleteSongAudio(uploadedS3Key);
            } catch (cleanupError) {
                console.error(
                    "Failed to clean up uploaded S3 object:",
                    cleanupError
                );
            }
        }

        next(error);
    }
};
export const getSongAudioUrl = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            next(new Error("Invalid song ID"));
            return;
        }

        const song = await songService.getSongById(id);

        if (!song) {
            next(new Error("Song not found"));
            return;
        }

        if (!song.s3_key) {
            next(new Error("Audio is not available for this song"));
            return;
        }

        const audioUrl = await generateSongAudioUrl(song.s3_key);

        sendSuccess(res, {
            statusCode: 200,
            message: "Audio URL generated successfully",
            data: {
                songId: song.id,
                audioUrl,
                expiresIn: 900
            }
        });

    } catch (error) {
        next(error);
    }
};
// Reading request bodies and parameters
// Validating song IDs for updates
// Calling the song service
// Returning HTTP 201 for creation
// Returning HTTP 200 for updates