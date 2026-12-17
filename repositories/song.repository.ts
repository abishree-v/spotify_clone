// database operations 

import { pool } from "../config/db";
import type { SongWriteInput } from "../types/song";

export interface Song {
    id: number;
    title: string;
    artist: string;
    album: string | null;
    duration: number | null;
    genre: string | null;
}

export interface SongSearchFilters {
    title?: string | undefined;
    artist?: string | undefined;
    album?: string | undefined;
}

const songColumns = "id, title, artist, album, duration, genre";

// CREATE operation
export const createSong = async (song: SongWriteInput): Promise<Song> => {
    const { title, artist, album, duration, genre } = song;
    const columns = ["title", "artist"];
    const values: (string | number | null)[] = [title, artist];
    const optionalColumns: Array<
        [string, string | number | null | undefined]
    > = [
        ["album", album],
        ["duration", duration],
        ["genre", genre]
    ];

    for (const [column, value] of optionalColumns) {
        if (value !== undefined) {
            columns.push(column);
            values.push(value);
        }
    }

    const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");

    const result = await pool.query(
        `INSERT INTO songs (${columns.join(", ")})
         VALUES (${placeholders})
         RETURNING ${songColumns}`,
        values
    );

    return result.rows[0];
};

// UPDATE operation
export const updateSong = async (
    id: number,
    song: SongWriteInput
): Promise<Song | null> => {
    const { title, artist, album, duration, genre } = song;

    // parameterized queries to prevent sql injection
    const result = await pool.query(
        `UPDATE songs
         SET title = $1,
             artist = $2,
             album = $3,
             duration = $4,
             genre = $5
         WHERE id = $6
         RETURNING ${songColumns}`,
        [title, artist, album ?? null, duration ?? null, genre ?? null, id]
    );

    return result.rows[0] || null;
};

export const getAllSongs = async () => {
    const result = await pool.query(
        `SELECT ${songColumns} FROM songs ORDER BY id`
    );
    return result.rows;
};

export const searchSongs = async (filters: SongSearchFilters) => {
    const conditions: string[] = [];
    const values: string[] = [];

    if (filters.title) {
        values.push(`%${filters.title}%`);
        conditions.push(`title ILIKE $${values.length}`);
    }

    if (filters.artist) {
        values.push(`%${filters.artist}%`);
        conditions.push(`artist ILIKE $${values.length}`);
    }

    if (filters.album) {
        values.push(`%${filters.album}%`);
        conditions.push(`album ILIKE $${values.length}`);
    }

    if (conditions.length === 0) {
        return getAllSongs();
    }

    const result = await pool.query(
        `SELECT ${songColumns}
         FROM songs
         WHERE ${conditions.join(" AND ")}
         ORDER BY id`,
        values
    );

    return result.rows;
};


// here we have not explicitly release the connectio
// it is handled by the pool itself. The pool will manage the connections and release them back to the pool when they are no longer needed.
// to do manually we can write it it in try..catch..finally


//client.connect() pool.connect() client.release() pool.end() client.end()


// code for updata and create song in the database using postgresql and nodejs
//use parameterized queries to prevent sql injection