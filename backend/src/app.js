import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";
import { ApiError } from "./utils/ApiError.js";
import { handleMulterError, cleanupTempFiles } from "./middlewares/multer.middlewares.js";
import userRouter from "./routes/user.routes.js";
import videoRouter from "./routes/video.routes.js";
import commentRouter from "./routes/comment.routes.js";
import likeRouter from "./routes/like.routes.js";
import playlistRouter from "./routes/playlist.routes.js";
import subscriptionRouter from "./routes/subscription.routes.js";
import tweetRouter from "./routes/tweet.routes.js";
import communityRouter from "./routes/community.routes.js";
import dashboardRouter from "./routes/dashboard.routes.js";
import healthcheckRouter from "./routes/healthcheck.routes.js";

const app = express();
const allowedOrigins = process.env.CORS_ORIGIN && process.env.CORS_ORIGIN.trim() !== "*"
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : true;

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(compression());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.use("/api/v1/healthcheck", healthcheckRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/likes", likeRouter);
app.use("/api/v1/playlists", playlistRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);
app.use("/api/v1/tweets", tweetRouter);
app.use("/api/v1/communities", communityRouter);
app.use("/api/v1/dashboard", dashboardRouter);

app.use((req, _res, next) => next(new ApiError(404, `Route ${req.method} ${req.originalUrl} was not found`)));
app.use(handleMulterError);
app.use(async (error, req, res, _next) => {
    await cleanupTempFiles(req);
    const statusCode = error.statusCode || error.status || 500;
    return res.status(statusCode).json({
        success: false,
        message: error.message || "Internal server error",
        errors: error.errors || [],
    });
});

export { app };
