import PlaylistModel from "../models/Playlist";
import {
    deletePlaylist,
    getPlaylist,
    updatePlaylist
} from "../services/playlist.service";

afterEach(() => {
    jest.restoreAllMocks();
});

test("updates a playlist only when its owner matches the authenticated user", async () => {
    const playlistId = "507f1f77bcf86cd799439011";
    const ownerId = "507f191e810c19729de860ea";
    const populate = jest.fn().mockResolvedValue(null);
    const updateSpy = jest
        .spyOn(PlaylistModel, "findOneAndUpdate")
        .mockReturnValue({ populate } as never);

    await expect(
        updatePlaylist(playlistId, "Renamed playlist", ownerId)
    ).rejects.toMatchObject({ statusCode: 404 });

    expect(updateSpy).toHaveBeenCalledWith(
        { _id: playlistId, owner: ownerId },
        { $set: { name: "Renamed playlist" } },
        { new: true, runValidators: true }
    );
});

test.each([
    ["read", getPlaylist],
    ["delete", deletePlaylist]
])("%s looks up playlists using both ID and owner", async (_operation, operation) => {
    const playlistId = "507f1f77bcf86cd799439011";
    const ownerId = "507f191e810c19729de860ea";
    const query = { populate: jest.fn().mockResolvedValue(null) };
    const isRead = operation === getPlaylist;
    const method = isRead ? "findOne" : "findOneAndDelete";
    const queryResult = isRead ? query : Promise.resolve(null);
    const lookupSpy = jest
        .spyOn(PlaylistModel, method)
        .mockReturnValue(queryResult as never);

    await expect(operation(playlistId, ownerId)).rejects.toMatchObject({
        statusCode: 404
    });

    expect(lookupSpy).toHaveBeenCalledWith({ _id: playlistId, owner: ownerId });
});
