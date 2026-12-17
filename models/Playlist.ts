import mongoose, { Schema } from "mongoose";

export interface Playlist {
    name: string;
    owner: mongoose.Types.ObjectId;
    songs: mongoose.Types.ObjectId[];
}

const playlistSchema = new Schema<Playlist>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 100
        },
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        songs: [{
            type: Schema.Types.ObjectId,
            ref: "Song"
        }]
    },
    {
        timestamps: true,
        strict: "throw"
    }
);

const PlaylistModel = mongoose.model<Playlist>("Playlist", playlistSchema);

export default PlaylistModel;


// mdefine the user model and db structure