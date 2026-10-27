import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

const uploadDirectory = path.resolve("public/temp");
fs.mkdirSync(uploadDirectory, { recursive: true });

const imageFields = new Set(["avatar", "coverImage", "thumbnail", "image", "postImage"]);
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDirectory),
    filename: (_req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
    },
});

const audioExtensions = new Set([".mp3", ".wav", ".aac", ".ogg", ".flac", ".m4a", ".wma", ".opus"]);
const videoExtensions = new Set([".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v", ".wmv"]);
const mediaFields = new Set(["videoFile", "audioFile", "mediaFile"]);

const fileFilter = (_req, file, cb) => {
    const isImage = imageFields.has(file.fieldname) && file.mimetype.startsWith("image/");
    const ext = path.extname(file.originalname).toLowerCase();
    const isMediaField = mediaFields.has(file.fieldname);
    const isAudio = file.mimetype.startsWith("audio/") || file.mimetype === "application/ogg" || audioExtensions.has(ext);
    const isVideo = file.mimetype.startsWith("video/") || videoExtensions.has(ext);
    const isMedia = isMediaField && (isAudio || isVideo);

    if (!isImage && !isMedia) return cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
    cb(null, true);
};

export const upload = multer({ storage, fileFilter, limits: { fileSize: 100 * 1024 * 1024 } });

export const handleMulterError = (error, _req, res, next) => {
    if (!(error instanceof multer.MulterError)) return next(error);
    const messages = {
        LIMIT_FILE_SIZE: "Uploaded files must be 100 MB or smaller.",
        LIMIT_UNEXPECTED_FILE: `Unexpected or unsupported file field "${error.field}".`,
    };
    return res.status(400).json({ success: false, message: messages[error.code] || error.message });
};
