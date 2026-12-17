import SongModel from "../models/Song";

test("applies Mongo defaults when optional song fields are omitted", () => {
    const song = new SongModel({
        title: "Test song",
        artist: "Test artist"
    });

    expect(song.album).toBe("Not mentioned");
    expect(song.duration).toBeNull();
    expect(song.genre).toBe("Not mentioned");
});

test("applies string length constraints", async () => {
    const song = new SongModel({
        title: "x".repeat(201),
        artist: "x".repeat(151),
        album: "x".repeat(201),
        genre: "x".repeat(101)
    });

    await expect(song.validate()).rejects.toThrow();
});

test("rejects invalid durations", async () => {
    const fractionalDuration = new SongModel({
        title: "Test song",
        artist: "Test artist",
        duration: 1.5
    });
    const oversizedDuration = new SongModel({
        title: "Test song",
        artist: "Test artist",
        duration: 86401
    });

    await expect(fractionalDuration.validate()).rejects.toThrow();
    await expect(oversizedDuration.validate()).rejects.toThrow();
});
