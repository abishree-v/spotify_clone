import request from "supertest";
import app from "../src/app";
import { getPool } from "../src/config/db";

describe("SQL song search route", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("searches by title and artist using parameterized SQL", async () => {
        const song = {
            id: 1,
            title: "Sun",
            artist: "Sunny",
            album: null,
            duration: null,
            genre: null
        };
        const query = jest.spyOn(getPool(), "query")
            .mockResolvedValueOnce({ rows: [song] } as never);

        const response = await request(app)
            .get("/api/songs")
            .query({ title: "sun", artist: "sunny" });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([song]);
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining("title ILIKE $1"),
            ["%sun%", "%sunny%", 51, 0]
        );
    });

    test("bounds an unfiltered catalog request", async () => {
        const query = jest.spyOn(getPool(), "query")
            .mockResolvedValueOnce({ rows: [] } as never);

        const response = await request(app).get("/api/songs");

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining("LIMIT $1 OFFSET $2"),
            [51, 0]
        );
    });
});
