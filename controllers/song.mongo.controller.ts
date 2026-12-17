
import type { NextFunction, Request, Response } from "express";

import {
    createSong,
    getAllSongs,
    searchSongs,
    updateSong,
    deleteSongByTitleAndArtist
} from "../services/song.mongo.service"; //no repeat
import { sendSuccess } from "../utils/response.utils";
import {
    mongoSongDeleteQuerySchema,
    mongoSongSearchQuerySchema
} from "../validation/song.validation";

// CREATE SONG
export const createMongoSongController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const song = await createSong(req.body);

        return sendSuccess(res, {
            statusCode: 201,
            message: "Song created successfully",
            data: song
        });

    } catch (error) {
        next(error);
    }
};


// GET ALL SONGS OR SEARCH
export const searchMongoSongsController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const hasSearchFilters = Object.keys(req.query).length > 0;
        let songs;

        if (hasSearchFilters) {
            const result = mongoSongSearchQuerySchema.safeParse(req.query);
            if (!result.success) {
                next(result.error);
                return;
            }

            songs = await searchSongs(result.data);
        } else {
            songs = await getAllSongs();
        }

        return sendSuccess(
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


// UPDATE SONG
export const updateMongoSongController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const song = await updateSong(req.params.id, req.body);

        return sendSuccess(res, {
            statusCode: 200,
            message: "Song updated successfully",
            data: song
        });

    } catch (error) {
        next(error);
    }
};


// DELETE SONG
export const deleteMongoSongController = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const result = mongoSongDeleteQuerySchema.safeParse(req.query);
        if (!result.success) {
            next(result.error);
            return;
        }

        const song = await deleteSongByTitleAndArtist(
            result.data.title,
            result.data.artist
        );

        return sendSuccess(res, {
            statusCode: 200,
            message: "Song deleted successfully",
            data: song
        });

    } catch (error) {
        next(error);
    }
};
