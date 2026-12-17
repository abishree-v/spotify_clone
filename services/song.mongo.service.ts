import mongoose from "mongoose";
import {
    createSong as createMongoSong,
    getAllSongs as getAllMongoSongs,
    searchSongs as searchMongoSongs,
    updateSong as updateMongoSong,
    deleteSongByTitleAndArtist as deleteMongoSongByTitleAndArtist
} from "../repositories/song.mongo.repository";
import type { SongSearchFilters } from "../repositories/song.mongo.repository";
import type { SongWriteInput } from "../types/song";

// Validation errors have an HTTP status that the error middleware can use.
export class SongServiceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number
    ) {
        super(message);
        this.name = "SongServiceError";
    }
}

const validateSongId = (id: unknown): string => {
    if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
        throw new SongServiceError("Invalid song ID", 400);
    }

    return id;
};

// CREATE
export const createSong = (song: SongWriteInput) => {
    return createMongoSong(song);
};

// READ - Get all songs
export const getAllSongs = () => getAllMongoSongs();

// READ - Search by title and/or artist
export const searchSongs = (filters: SongSearchFilters) => {
    if (!filters.title && !filters.artist) {
        return getAllMongoSongs();
    }

    return searchMongoSongs(filters);
};

// UPDATE
export const updateSong = async (id: unknown, song: SongWriteInput) => {
    const validId = validateSongId(id);

    const updatedSong = await updateMongoSong(validId, song);

    if (!updatedSong) {
        throw new SongServiceError("Song not found", 404);
    }

    return updatedSong;
};

// DELETE
export const deleteSongByTitleAndArtist = async (
    title: string,
    artist: string
) => {
    const deletedSong = await deleteMongoSongByTitleAndArtist(title, artist);
    if (!deletedSong) {
        throw new SongServiceError("Song not found", 404);
    }

    return deletedSong;
};
