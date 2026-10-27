import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";

const uploadDirectory = path.resolve("public/temp");
fs.mkdirSync(uploadDirectory, { recursive: true });

// Clean up any stale temp files on startup (ignoring .gitkeep)
try {
    const existingFiles = fs.readdirSync(uploadDirectory);
    for (const file of existingFiles) {
        if (file !== ".gitkeep") {
            fs.unlink(path.join(uploadDirectory, file), () => {});
        }
    }
} catch {
    // Silently ignore cleanup errors
}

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

export const cleanupTempFiles = async (req) => {
    if (!req) return;
    try {
        const filePaths = [];
        if (req.file?.path) {
            filePaths.push(req.file.path);
        }
        if (req.files) {
            if (Array.isArray(req.files)) {
                for (const file of req.files) {
                    if (file?.path) filePaths.push(file.path);
                }
            } else if (typeof req.files === "object") {
                for (const field of Object.values(req.files)) {
                    if (Array.isArray(field)) {
                        for (const file of field) {
                            if (file?.path) filePaths.push(file.path);
                        }
                    } else if (field?.path) {
                        filePaths.push(field.path);
                    }
                }
            }
        }
        await Promise.all(
            filePaths.map((filePath) => fs.promises.unlink(filePath).catch(() => undefined))
        );
    } catch {
        // Silently ignore cleanup errors
    }
};

export const handleMulterError = async (error, req, res, next) => {
    if (!(error instanceof multer.MulterError)) return next(error);
    await cleanupTempFiles(req);
    const messages = {
        LIMIT_FILE_SIZE: "Uploaded files must be 100 MB or smaller.",
        LIMIT_UNEXPECTED_FILE: `Unexpected or unsupported file field "${error.field}".`,
    };
    return res.status(400).json({ success: false, message: messages[error.code] || error.message });
};
