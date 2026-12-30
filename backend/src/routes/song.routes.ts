

import { Router } from "express";
import * as songController from "../controllers/song.controller";
import { validate } from "../middleware/validate.middleware";
import { uploadSongFile } from "../middleware/upload.middleware";
import {
    createSongSchema,
    updateSongSchema
} from "../validation/song.validation";
import { requireAuth, requireRole } from "../middleware/auth.middleware";

const router = Router();
router.get("/", songController.searchSong);
// in app.ts there is app.use("/api/songs", songRoutes); 
// so express combain this as 
router.get(
    "/:id/audio",
    requireAuth,
    songController.getSongAudioUrl
);
router.post(
    "/",
    requireAuth,
    requireRole("admin"),
    validate(createSongSchema),
    songController.createSong
);
router.post(
    "/:id/audio",
    requireAuth,
    requireRole("admin"),
    uploadSongFile,
    songController.uploadSongAudioController
);
router.put(
    "/:id",
    requireAuth,
    requireRole("admin"),
    validate(updateSongSchema),
    songController.updateSong
);

router.delete(
    "/",
    requireAuth,
    requireRole("admin"),
    songController.deleteSong
);

export default router;

// helps to add song to the database and update song details in the database.
// it is mount to the app.ts file and the base route is /api/songs
// also add validation with zod routing 