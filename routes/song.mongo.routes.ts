
import { Router } from "express";

import {
    createMongoSongController,
    searchMongoSongsController,
    updateMongoSongController,
    deleteMongoSongController
} from "../controllers/song.mongo.controller";
import { validate } from "../middleware/validate.middleware";

// use the zod validation
import {
    createSongSchema,
    updateSongSchema
} from "../validation/song.validation";
import { requireAuth, requireRole } from "../middleware/auth.middleware";

const router = Router();

// CREATE
router.post(
    "/",
    requireAuth,
    requireRole("admin"),
    validate(createSongSchema),
    createMongoSongController
);

// READ - Get all songs or search by title/artist
router.get("/", searchMongoSongsController);

// UPDATE
router.put(
    "/:id",
    requireAuth,
    requireRole("admin"),
    validate(updateSongSchema),
    updateMongoSongController
);

// DELETE
router.delete("/", requireAuth, requireRole("admin"), deleteMongoSongController);

export default router;
