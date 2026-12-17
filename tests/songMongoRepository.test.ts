import {
    deleteSongByTitleAndArtist,
    searchSongs
} from "../repositories/song.mongo.repository";

test("builds case-insensitive literal filters for title and artist", () => {
    const query = searchSongs({
        title: "sun.",
        artist: "sunny"
    });

    expect(query.getFilter()).toEqual({
        title: /sun\./i,
        artist: /sunny/i
    });
});

test("deletes using the exact title and artist", () => {
    const query = deleteSongByTitleAndArtist("Sun", "Sunny");

    expect(query.getFilter()).toEqual({
        title: "Sun",
        artist: "Sunny"
    });
});
