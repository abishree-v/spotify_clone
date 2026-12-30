// database operations 

import { getPool } from "../config/db";
import type { Song } from "../models/Song";
import type { SongWriteInput } from "../types/song";

export interface SongSearchFilters {
    title?: string | undefined;
    artist?: string | undefined;
    album?: string | undefined;
    limit?: number | undefined;
    offset?: number | undefined;
}

const DEFAULT_PAGE_SIZE = 51;
const songColumns = "id, title, artist, album, duration, genre, s3_key";
const escapeLikePattern = (value: string) =>
    value.replace(/[\\%_]/g, "\\$&");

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

    const result = await getPool().query(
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
    const result = await getPool().query(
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

export const getAllSongs = async (
    { limit = DEFAULT_PAGE_SIZE, offset = 0 }: Pick<
        SongSearchFilters,
        "limit" | "offset"
    > = {}
) => {
    const result = await getPool().query(
        `SELECT ${songColumns}
         FROM songs
         ORDER BY id
         LIMIT $1 OFFSET $2`,
        [limit, offset]
    );
    return result.rows;
};

export const searchSongs = async (filters: SongSearchFilters) => {
    const conditions: string[] = [];
    const values: (string | number)[] = [];

    if (filters.title) {
        values.push(`%${escapeLikePattern(filters.title)}%`);
        conditions.push(`title ILIKE $${values.length} ESCAPE E'\\\\'`);
    //  conditions = [
    // "title ILIKE $1 ESCAPE E'\\\\'"];
    }

    if (filters.artist) {
        values.push(`%${escapeLikePattern(filters.artist)}%`);
        conditions.push(`artist ILIKE $${values.length} ESCAPE E'\\\\'`);
    }

    if (filters.album) {
        values.push(`%${escapeLikePattern(filters.album)}%`);
        conditions.push(`album ILIKE $${values.length} ESCAPE E'\\\\'`);
    }

    if (conditions.length === 0) {
        return getAllSongs(filters);
    }

    values.push(filters.limit ?? DEFAULT_PAGE_SIZE);
    const limitPlaceholder = `$${values.length}`;
    values.push(filters.offset ?? 0);
    const offsetPlaceholder = `$${values.length}`;

    const result = await getPool().query(
        `SELECT ${songColumns}
         FROM songs
         WHERE ${conditions.join(" AND ")}
         ORDER BY id
         LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
        values
    );

    return result.rows;
};

export const deleteSongByTitleAndArtist = async (
    title: string,
    artist: string
): Promise<Song | null> => {
    const result = await getPool().query(
        `WITH song_to_delete AS (
             SELECT id
             FROM songs
             WHERE title = $1 AND artist = $2
             ORDER BY id
             LIMIT 1
             FOR UPDATE
         )
         DELETE FROM songs AS song
         USING song_to_delete
         WHERE song.id = song_to_delete.id
         RETURNING ${songColumns}`,
        [title, artist]
    );

    return result.rows[0] ?? null;
};

// UPDATE song audio S3 key
export const updateSongAudioKey = async (
    id: number,
    s3Key: string
): Promise<Song | null> => {
    const result = await getPool().query(
        `UPDATE songs
         SET s3_key = $1
         WHERE id = $2
         RETURNING ${songColumns}`,
        [s3Key, id]
    );

    return result.rows[0] ?? null;
};

export const getSongById = async (
    id: number
): Promise<Song | null> => {
    const result = await getPool().query(
        `SELECT ${songColumns}
         FROM songs
         WHERE id = $1`,
        [id]
    );

    return result.rows[0] ?? null;
};
// here we have not explicitly release the connection
// it is handled by the pool itself. The pool will manage the connections and release them back to the pool when they are no longer needed.
// to do manually we can write it it in try..catch..finally


//client.connect() pool.connect() client.release() pool.end() client.end()


// code for updata and create song in the database using postgresql and nodejs
//use parameterized queries to prevent sql injection