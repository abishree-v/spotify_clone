import { getPool } from "../src/config/db";
import {
    deleteSongByTitleAndArtist,
    getAllSongs,
    searchSongs
} from "../src/repositories/song.repository";

afterEach(() => {
    jest.restoreAllMocks();
});

test("search treats SQL wildcard characters as literal text", async () => {
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: []
    } as never);

    await searchSongs({ title: "100%_rock\\", artist: "Sunny" });

    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("title ILIKE $1 ESCAPE"),
        ["%100\\%\\_rock\\\\%", "%Sunny%", 51, 0]
    );
});

test("bounds the default catalog query", async () => {
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: []
    } as never);

    await getAllSongs();

    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("LIMIT $1 OFFSET $2"),
        [51, 0]
    );
});

test("applies requested result pagination using SQL parameters", async () => {
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: []
    } as never);

    await searchSongs({ title: "Moon", limit: 51, offset: 100 });

    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("LIMIT $2 OFFSET $3"),
        ["%Moon%", 51, 100]
    );
});

test("deletes one exact title and artist match with parameterized SQL", async () => {
    const song = {
        id: 3,
        title: "Sun",
        artist: "Sunny",
        album: null,
        duration: null,
        genre: null
    };
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: [song]
    } as never);

    await expect(deleteSongByTitleAndArtist("Sun", "Sunny")).resolves.toEqual(song);
    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("WHERE title = $1 AND artist = $2"),
        ["Sun", "Sunny"]
    );
});
