
import mongoose, { Schema } from "mongoose";

// 1. Define the structure of a Song
export interface Song {
    title: string;
    artist: string;
    album: string | null;
    duration: number | null;
    genre: string | null;
}
// create more strict
// 2. Create the MongoDB schema
const songSchema = new Schema<Song>(
    {
        title: {
            type: String,
            required: [true, "Title is required"],
            trim: true,
            minlength: [1, "Title is required"],
            maxlength: [200, "Title cannot exceed 200 characters"]
        },
        artist: {
            type: String,
            required: [true, "Artist is required"],
            trim: true,
            minlength: [1, "Artist is required"],
            maxlength: [150, "Artist cannot exceed 150 characters"]
        },
        album: {
            type: String,
            trim: true,
            maxlength: [200, "Album cannot exceed 200 characters"],
            default: "Not mentioned"
        },
        duration: {
            type: Number,
            default: null,
            min: [1, "Duration must be greater than zero"],
            max: [86400, "Duration cannot exceed 24 hours"],
            validate: {
                validator: Number.isInteger,
                message: "Duration must be an integer"
            }
        },
        genre: {
            type: String,
            trim: true,
            maxlength: [100, "Genre cannot exceed 100 characters"],
            default: "Not mentioned"
        }
    },
    {
        timestamps: true,
        strict: "throw"
    }
);

// 3. Create and export the model
const SongModel = mongoose.model<Song>("Song", songSchema);

export default SongModel;
