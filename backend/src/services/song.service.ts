// controll http request, businesss logic and repo handling of db queries 

import * as songRepository from "../repositories/song.repository";
import type { SongSearchFilters } from "../repositories/song.repository";
import type { SongWriteInput } from "../types/song";
import { deleteSongAudio } from "./s3.service";

export const createSong = async (song: SongWriteInput) => {
    if (!song.title || !song.artist) {
        throw new Error("Title and artist are required");
    }

    return songRepository.createSong(song);
};

export const updateSong = async (
    id: number,
    songInput: SongWriteInput
) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new Error("Invalid song ID");
    }

    if (!songInput.title || !songInput.artist) {
        throw new Error("Title and artist are required");
    }

    const song = await songRepository.updateSong(id, songInput);

    if (!song) {
        throw new Error("Song not found");
    }

    // update when so not found edge case
    return song;
};
export const getAllSongs = async (
    pagination?: Pick<SongSearchFilters, "limit" | "offset">
) => {
    return await songRepository.getAllSongs(pagination);
};

export const searchSongs = async (filters: SongSearchFilters) => {
    return await songRepository.searchSongs(filters);
};

export const deleteSongByTitleAndArtist = async (
    title: string,
    artist: string
) => {
    const song = await songRepository.deleteSongByTitleAndArtist(
        title,
        artist
    );

    if (!song) {
        throw new Error("Song not found");
    }

    // Delete associated audio from S3.
    if (song.s3_key) {
        try {
            await deleteSongAudio(song.s3_key);
        } catch (error) {
            console.error(
                "Failed to delete song audio from S3:",
                error
            );
        }
    }

    return song;
};
export const updateSongAudioKey = async (
    id: number,
    s3Key: string
) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new Error("Invalid song ID");
    }

    if (!s3Key) {
        throw new Error("S3 audio key is required");
    }

    const song = await songRepository.updateSongAudioKey(id, s3Key);

    if (!song) {
        throw new Error("Song not found");
    }

    return song;
};
export const getSongById = async (id: number) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new Error("Invalid song ID");
    }

    return songRepository.getSongById(id);
};