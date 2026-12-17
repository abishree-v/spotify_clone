import { updateSong, SongServiceError } from "../services/song.mongo.service";

describe("Mongo song service validation", () => {
    test("rejects an invalid Mongo song ID before querying the repository", async () => {
        await expect(updateSong("not-an-object-id", {
            title: "Test song",
            artist: "Test artist"
        }))
            .rejects.toMatchObject({
                name: "SongServiceError",
                statusCode: 400,
                message: "Invalid song ID"
            });
    });
});


// service layer will handle the chekcs