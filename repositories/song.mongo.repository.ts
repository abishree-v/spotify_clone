
import SongModel from "../models/Song";
import type { SongWriteInput } from "../types/song";

export interface SongSearchFilters {
    title?: string | undefined;
    artist?: string | undefined;
}

// CREATE operation
export const createSong = async (song: SongWriteInput) => {
    const { title, artist, album, duration, genre } = song;
    const songData: {
        title: string;
        artist: string;
        album?: string | null;
        duration?: number | null;
        genre?: string | null;
    } = {
        title,
        artist
    };

    if (album !== undefined) songData.album = album;
    if (duration !== undefined) songData.duration = duration;
    if (genre !== undefined) songData.genre = genre;

    const createdSong = await SongModel.create(songData);

    return createdSong;
};
// READ - Get all songs
export const getAllSongs = async () => {
    const songs = await SongModel.find();

    return songs;
};

export const searchSongs = (filters: SongSearchFilters) => {
    const query: { title?: RegExp; artist?: RegExp } = {};
    const escapeRegex = (value: string) =>
        value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    if (filters.title) {
        query.title = new RegExp(escapeRegex(filters.title), "i");
    }

    if (filters.artist) {
        query.artist = new RegExp(escapeRegex(filters.artist), "i");
    }

    return SongModel.find(query);
};


// UPDATE operation
export const updateSong = async (
    id: string,
    song: SongWriteInput
) => {
    const updatedSong = await SongModel.findByIdAndUpdate(
        id,
        {
            title: song.title,
            artist: song.artist,
            album: song.album ?? null,
            duration: song.duration ?? null,
            genre: song.genre ?? null
        },
        {
            new: true,
            runValidators: true
        }
    );

    return updatedSong;
};


// DELETE operation
export const deleteSongByTitleAndArtist = (title: string, artist: string) => {
    return SongModel.findOneAndDelete({ title, artist });
};
