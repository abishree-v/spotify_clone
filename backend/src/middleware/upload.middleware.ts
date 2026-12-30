import multer from "multer";
import type { Request, Response, NextFunction } from "express";
import { fileTypeFromBuffer } from "file-type";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 20 * 1024 * 1024,
        files: 1
    },
    fileFilter: (_req, file, callback) => {
        if (file.mimetype !== "audio/mpeg") {
            return callback(
                new Error("Only MP3 audio files are allowed")
            );
        }

        callback(null, true);
    }
});

const validateMp3Content = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        if (!req.file) {
            next();
            return;
        }

        const detectedType = await fileTypeFromBuffer(req.file.buffer);

        if (detectedType?.mime !== "audio/mpeg") {
            next(new Error("Uploaded file is not a valid MP3"));
            return;
        }

        next();
    } catch (error) {
        next(error);
    }
};

const uploadSingleAudio = upload.single("audio");

export const uploadSongFile = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    uploadSingleAudio(req, res, (error) => {
        if (error) {
            next(error);
            return;
        }

        void validateMp3Content(req, res, next);
    });
};