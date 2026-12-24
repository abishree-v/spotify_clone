import {
    createSongSchema,
    searchSongQuerySchema
} from "../src/validation/song.validation";

test("validates Song string lengths and duration limits", () => {
    expect(createSongSchema.safeParse({
        title: "x".repeat(201),
        artist: "Test artist"
    }).success).toBe(false);

    expect(createSongSchema.safeParse({
        title: "Test song",
        artist: "Test artist",
        duration: 86401
    }).success).toBe(false);

    expect(createSongSchema.safeParse({
        title: "Test song",
        artist: "Test artist",
        album: "Test album",
        duration: 180,
        genre: "Rock"
    }).success).toBe(true);
});

test("rejects unknown Song fields", () => {
    expect(createSongSchema.safeParse({
        title: "Test song",
        artist: "Test artist",
        unknownField: true
    }).success).toBe(false);
});

test("validates bounded song search pagination", () => {
    expect(searchSongQuerySchema.safeParse({
        title: "Moon",
        limit: "51",
        offset: "100"
    }).success).toBe(true);

    expect(searchSongQuerySchema.safeParse({
        title: "Moon",
        limit: "52",
        offset: "0"
    }).success).toBe(false);

    expect(searchSongQuerySchema.safeParse({
        title: "Moon",
        limit: "50",
        offset: "-1"
    }).success).toBe(false);
});
