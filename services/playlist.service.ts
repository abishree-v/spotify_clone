import mongoose from "mongoose";
import PlaylistModel from "../models/Playlist";
import SongModel from "../models/Song";

export class PlaylistServiceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number
    ) {
        super(message);
        this.name = "PlaylistServiceError";
    }
}

const validateObjectId = (id: unknown, label: string): string => {
    if (typeof id !== "string" || !mongoose.isObjectIdOrHexString(id)) {
        throw new PlaylistServiceError(`Invalid ${label} ID`, 400);
    }

    return id;
};

const findOwnedPlaylist = async (playlistId: unknown, ownerId: string) => {
    const id = validateObjectId(playlistId, "playlist");
    const playlist = await PlaylistModel.findOne({ _id: id, owner: ownerId })
        .populate("songs");

    if (!playlist) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return playlist;
};

export const getPlaylists = (ownerId: string) =>
    PlaylistModel.find({ owner: ownerId }).populate("songs");

export const getPlaylist = (playlistId: unknown, ownerId: string) =>
    findOwnedPlaylist(playlistId, ownerId);

export const createPlaylist = (name: string, ownerId: string) =>
    PlaylistModel.create({ name, owner: ownerId });

export const updatePlaylist = async (
    playlistId: unknown,
    name: string,
    ownerId: string
) => {
    const id = validateObjectId(playlistId, "playlist");
    const playlist = await PlaylistModel.findOneAndUpdate(
        { _id: id, owner: ownerId },
        { $set: { name } },
        { new: true, runValidators: true }
    ).populate("songs");

    if (!playlist) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return playlist;
};

export const deletePlaylist = async (playlistId: unknown, ownerId: string) => {
    const id = validateObjectId(playlistId, "playlist");
    const playlist = await PlaylistModel.findOneAndDelete({
        _id: id,
        owner: ownerId
    });

    if (!playlist) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return playlist;
};

export const addSongToPlaylist = async (
    playlistId: unknown,
    songId: unknown,
    ownerId: string
) => {
    const playlist = await findOwnedPlaylist(playlistId, ownerId);
    const validSongId = validateObjectId(songId, "song");
    const songExists = await SongModel.exists({ _id: validSongId });

    if (!songExists) {
        throw new PlaylistServiceError("Song not found", 404);
    }

    const updatedPlaylist = await PlaylistModel.findOneAndUpdate(
        { _id: playlist.id, owner: ownerId },
        { $addToSet: { songs: validSongId } },
        { new: true, runValidators: true }
    ).populate("songs");

    if (!updatedPlaylist) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return updatedPlaylist;
};

export const removeSongFromPlaylist = async (
    playlistId: unknown,
    songId: unknown,
    ownerId: string
) => {
    const id = validateObjectId(playlistId, "playlist");
    const validSongId = validateObjectId(songId, "song");
    const playlist = await PlaylistModel.findOneAndUpdate(
        { _id: id, owner: ownerId },
        { $pull: { songs: validSongId } },
        { new: true, runValidators: true }
    ).populate("songs");

    if (!playlist) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return playlist;
};
