import mongoose, { isValidObjectId } from "mongoose";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { Comment } from "../models/comment.model.js";
import { Like } from "../models/like.model.js";
import { Playlist } from "../models/playlist.model.js";
import { Community } from "../models/community.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js";
import { cleanupTempFiles } from "../middlewares/multer.middlewares.js";

const pageValues = (page, limit) => ({
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10)),
});

const escapedRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseTags = (raw) => {
    if (!raw) return [];
    let list = [];
    if (Array.isArray(raw)) {
        list = raw.flatMap((item) => String(item).split(/[,\s]+/));
    } else if (typeof raw === "string") {
        list = raw.split(/[,\s]+/);
    }
    return [...new Set(
        list
            .map((t) => t.replace(/^[#/]+/, "").trim().toLowerCase())
            .filter((t) => t.length > 0 && t.length <= 40)
    )];
};

const getAllVideos = asyncHandler(async (req, res) => {
    const { page, limit } = pageValues(req.query.page, req.query.limit);
    const { query, userId, tag, mediaType, communityId } = req.query;
    const sortBy = ["createdAt", "updatedAt", "title", "views", "duration"].includes(req.query.sortBy)
        ? req.query.sortBy
        : "createdAt";
    const sortType = req.query.sortType === "asc" ? 1 : -1;
    const filter = {};

    if (userId) {
        if (!isValidObjectId(userId)) throw new ApiError(400, "Invalid user id");
        filter.owner = userId;
        if (!req.user || userId !== req.user._id.toString()) filter.isPublished = true;
    } else {
        filter.isPublished = true;
    }
    if (tag?.trim()) {
        const cleanedTag = tag.replace(/^[#/]+/, "").trim().toLowerCase();
        filter.tags = cleanedTag;
    }
    if (mediaType && ["video", "audio", "post"].includes(mediaType.toLowerCase())) {
        filter.mediaType = mediaType.toLowerCase();
    }
    if (query?.trim()) {
        const text = new RegExp(escapedRegex(query.trim()), "i");
        filter.$or = [{ title: text }, { description: text }, { tags: text }];
    }

    // Community scoping:
    // If a valid communityId is provided: scope strictly to that community.
    // If communityId === "all": do not filter by community.
    // Otherwise: scope to unassigned community tapes (null)
    if (communityId && isValidObjectId(communityId)) {
        filter.community = communityId;
    } else if (communityId !== "all") {
        filter.community = null;
    }

    const [videos, total] = await Promise.all([
        Video.find(filter)
            .sort({ [sortBy]: sortType })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("owner", "fullName username avatar")
            .populate("community", "name avatar isPrivate")
            .lean(),
        Video.countDocuments(filter),
    ]);

    // Normalize mediaType if any video was previously misclassified as audio
    videos.forEach((v) => {
        if (v.mediaType === "audio" && /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)($|\?)/i.test(v.videoFile || "")) {
            v.mediaType = "video";
        }
    });

    return res.status(200).json(new ApiResponse(200, {
        videos,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "Videos fetched successfully"));
});

const publishAVideo = asyncHandler(async (req, res) => {
    const title = req.body.title?.trim();
    const description = req.body.description?.trim();
    const tags = parseTags(req.body.tags);

    const rawCommunityId = req.body.communityId || req.body.community;
    let community = null;
    if (rawCommunityId && isValidObjectId(rawCommunityId) && rawCommunityId !== "global" && rawCommunityId !== "null") {
        community = rawCommunityId;
    }

    if (!title || !description) throw new ApiError(400, "Title and description are required");

    const requestedType = (req.body.mediaType || "").toLowerCase();
    const isPost = requestedType === "post" || requestedType === "image";

    if (isPost) {
        // Image post: requires an image (from thumbnail, image, or videoFile field)
        const imageFile = req.files?.thumbnail?.[0] || req.files?.image?.[0] || req.files?.videoFile?.[0];
        const imageLocalPath = imageFile?.path;
        if (!imageLocalPath) throw new ApiError(400, "Image file is required for post");

        const uploadedImage = await uploadOnCloudinary(imageLocalPath);
        if (!uploadedImage) {
            throw new ApiError(502, "Unable to upload post image");
        }

        const imageUrl = uploadedImage.secure_url || uploadedImage.url;
        const publicId = uploadedImage.public_id || "";

        const post = await Video.create({
            title,
            description,
            mediaType: "post",
            videoFile: imageUrl,
            videoFilePublicId: publicId,
            thumbnail: imageUrl,
            thumbnailPublicId: publicId,
            duration: 0,
            tags,
            owner: req.user._id,
            community,
        });

        await post.populate("owner", "fullName username avatar");
        if (community) {
            await post.populate("community", "name avatar isPrivate");
        }
        await cleanupTempFiles(req);
        return res.status(201).json(new ApiResponse(201, post, "Post published successfully"));
    }

    // Select media file based on requested type: if audio was requested, check audioFile first; otherwise videoFile first
    const mediaFile = requestedType === "audio" || requestedType === "song"
        ? (req.files?.audioFile?.[0] || req.files?.videoFile?.[0])
        : (req.files?.videoFile?.[0] || req.files?.audioFile?.[0]);
    const mediaLocalPath = mediaFile?.path;
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;

    if (!mediaLocalPath || !thumbnailLocalPath) throw new ApiError(400, "Both media file (video or song) and thumbnail are required");

    const originalName = mediaFile?.originalname || "";
    const mimeType = mediaFile?.mimetype || "";
    const isVideoExtension = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)$/i.test(originalName);
    const isAudioExtension = /\.(mp3|wav|aac|ogg|flac|m4a|wma|opus|weba)$/i.test(originalName);

    let isAudio = false;
    if (requestedType === "video" || isVideoExtension || mimeType.startsWith("video/")) {
        isAudio = false;
    } else if (requestedType === "audio" || requestedType === "song" || isAudioExtension || mimeType.startsWith("audio/")) {
        isAudio = true;
    } else {
        isAudio = mediaFile?.fieldname === "audioFile";
    }
    const mediaType = isAudio ? "audio" : "video";

    const [uploadedMedia, uploadedThumbnail] = await Promise.all([
        uploadOnCloudinary(mediaLocalPath),
        uploadOnCloudinary(thumbnailLocalPath),
    ]);
    if (!uploadedMedia || !uploadedThumbnail) {
        if (uploadedMedia?.public_id) await deleteFromCloudinary(uploadedMedia.public_id, "video");
        if (uploadedThumbnail?.public_id) await deleteFromCloudinary(uploadedThumbnail.public_id, "image");
        throw new ApiError(502, "Unable to upload media assets");
    }

    const video = await Video.create({
        title,
        description,
        mediaType,
        videoFile: uploadedMedia.secure_url || uploadedMedia.url,
        videoFilePublicId: uploadedMedia.public_id || "",
        thumbnail: uploadedThumbnail.secure_url || uploadedThumbnail.url,
        thumbnailPublicId: uploadedThumbnail.public_id || "",
        duration: Number(uploadedMedia.duration) || 0,
        tags,
        owner: req.user._id,
        community,
    });
    await video.populate("owner", "fullName username avatar");
    if (community) {
        await video.populate("community", "name avatar isPrivate");
    }
    await cleanupTempFiles(req);
    return res.status(201).json(new ApiResponse(201, video, isAudio ? "Song published successfully" : "Video published successfully"));
});

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const video = await Video.findById(videoId)
        .populate("owner", "fullName username avatar")
        .populate("community", "name avatar isPrivate");
    if (!video || (!video.isPublished && (!req.user || video.owner._id.toString() !== req.user._id.toString()))) {
        throw new ApiError(404, "Video does not exist");
    }

    const updates = [Video.updateOne({ _id: videoId }, { $inc: { views: 1 } })];
    if (req.user?._id && isValidObjectId(videoId)) {
        const vidObjId = new mongoose.Types.ObjectId(videoId);
        updates.push(
            (async () => {
                await User.updateOne({ _id: req.user._id }, { $pull: { watchHistory: vidObjId } });
                await User.updateOne({ _id: req.user._id }, { $push: { watchHistory: vidObjId } });
            })()
        );
    }
    await Promise.all(updates);
    const data = video.toObject();
    // Auto-heal mediaType if video was mistakenly saved as audio
    const fileUrl = (data.videoFile || "").toLowerCase();
    const isVideoFile = /\.(mp4|webm|mov|mkv|avi|m4v|3gp|flv|wmv)($|\?)/i.test(fileUrl);
    if (data.mediaType === "audio" && isVideoFile) {
        data.mediaType = "video";
        Video.updateOne({ _id: video._id }, { $set: { mediaType: "video" } }).catch(() => undefined);
    }
    data.views += 1;
    return res.status(200).json(new ApiResponse(200, data, "Video fetched successfully"));
});

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");
    const video = await Video.findOne({ _id: videoId, owner: req.user._id });
    if (!video) throw new ApiError(404, "Video not found or you are not allowed to edit it");

    if (req.body.title !== undefined) {
        const title = req.body.title?.trim();
        if (!title) throw new ApiError(400, "Video title cannot be empty");
        video.title = title;
    }
    if (req.body.description !== undefined) {
        const description = req.body.description?.trim();
        if (!description) throw new ApiError(400, "Video description cannot be empty");
        video.description = description;
    }
    if (req.body.tags !== undefined) {
        video.tags = parseTags(req.body.tags);
    }
    if (req.body.mediaType && ["video", "audio", "post"].includes(req.body.mediaType.toLowerCase())) {
        video.mediaType = req.body.mediaType.toLowerCase();
    }
    if (req.file?.path) {
        const thumbnail = await uploadOnCloudinary(req.file.path);
        if (!thumbnail) throw new ApiError(502, "Unable to upload thumbnail");
        const previousPublicId = video.thumbnailPublicId;
        video.thumbnail = thumbnail.secure_url || thumbnail.url;
        video.thumbnailPublicId = thumbnail.public_id || "";
        await deleteFromCloudinary(previousPublicId, "image");
    }
    if (!video.isModified()) throw new ApiError(400, "Provide video details or a thumbnail to update");

    await video.save();
    return res.status(200).json(new ApiResponse(200, video, "Video updated successfully"));
});

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");
    const video = await Video.findOneAndDelete({ _id: videoId, owner: req.user._id });
    if (!video) throw new ApiError(404, "Video not found or you are not allowed to delete it");

    const isVideo = video.mediaType === "video";
    const mediaCloudinaryType = isVideo ? "video" : (video.mediaType === "audio" ? "video" : "image");
    await Promise.all([
        Comment.deleteMany({ video: videoId }),
        Like.deleteMany({ video: videoId }),
        Playlist.updateMany({ videos: videoId }, { $pull: { videos: videoId } }),
        User.updateMany({ watchHistory: videoId }, { $pull: { watchHistory: videoId } }),
        deleteFromCloudinary(video.videoFilePublicId, mediaCloudinaryType),
        video.thumbnailPublicId && video.thumbnailPublicId !== video.videoFilePublicId
            ? deleteFromCloudinary(video.thumbnailPublicId, "image")
            : Promise.resolve(),
    ]);
    return res.status(200).json(new ApiResponse(200, { _id: videoId }, "Video deleted successfully"));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");
    const video = await Video.findOne({ _id: videoId, owner: req.user._id });
    if (!video) throw new ApiError(404, "Video not found or you are not allowed to update it");

    video.isPublished = !video.isPublished;
    await video.save();
    return res.status(200).json(new ApiResponse(200, video, `Video ${video.isPublished ? "published" : "unpublished"} successfully`));
});

const getPopularTags = asyncHandler(async (req, res) => {
    const { communityId } = req.query;
    const match = { isPublished: true, tags: { $exists: true, $ne: [] } };

    let communityDoc = null;
    if (communityId && isValidObjectId(communityId)) {
        match.community = new mongoose.Types.ObjectId(communityId);
        communityDoc = await Community.findById(communityId).select("tagBarConfig").lean();
    } else if (communityId !== "all") {
        match.community = null;
    }

    const tagConfig = communityDoc?.tagBarConfig || {
        mode: "hybrid",
        maxTags: 10,
        customTags: [],
        showAudioFilter: true,
        showPostsFilter: true,
    };

    const maxLimit = Math.max(1, Math.min(50, Number(tagConfig.maxTags) || 10));

    const [popularTagsAgg, hasAudioRaw, hasPostsRaw] = await Promise.all([
        Video.aggregate([
            { $match: match },
            { $unwind: "$tags" },
            { $project: { tag: { $trim: { input: "$tags" } } } },
            { $match: { tag: { $nin: ["", null] } } },
            { $group: { _id: { $toLower: "$tag" }, count: { $sum: 1 } } },
            { $match: { count: { $gt: 0 } } },
            { $sort: { count: -1 } },
            { $limit: 30 },
            { $project: { _id: 0, tag: "$_id", count: 1 } },
        ]),
        Video.exists({
            isPublished: true,
            mediaType: "audio",
            ...(communityId && isValidObjectId(communityId)
                ? { community: new mongoose.Types.ObjectId(communityId) }
                : communityId !== "all"
                ? { community: null }
                : {}),
        }),
        Video.exists({
            isPublished: true,
            mediaType: "post",
            ...(communityId && isValidObjectId(communityId)
                ? { community: new mongoose.Types.ObjectId(communityId) }
                : communityId !== "all"
                ? { community: null }
                : {}),
        }),
    ]);

    let finalTags = [];
    const mode = tagConfig.mode || "hybrid";
    const customTags = (Array.isArray(tagConfig.customTags) ? tagConfig.customTags : [])
        .map((t) => String(t).replace(/^[#/]+/, "").trim().toLowerCase())
        .filter(Boolean);

    if (mode === "curated") {
        finalTags = customTags.map((t) => {
            const found = popularTagsAgg.find((p) => p.tag === t);
            return { tag: t, count: found ? found.count : 1 };
        }).slice(0, maxLimit);
    } else if (mode === "auto") {
        finalTags = popularTagsAgg.slice(0, maxLimit);
    } else {
        // "hybrid": curated tags first, then popular tags
        const curatedList = customTags.map((t) => {
            const found = popularTagsAgg.find((p) => p.tag === t);
            return { tag: t, count: found ? found.count : 1 };
        });
        const curatedSet = new Set(customTags);
        const remaining = popularTagsAgg.filter((p) => !curatedSet.has(p.tag));
        finalTags = [...curatedList, ...remaining].slice(0, maxLimit);
    }

    const hasAudio = tagConfig.showAudioFilter !== false && Boolean(hasAudioRaw);
    const hasPosts = tagConfig.showPostsFilter !== false && Boolean(hasPostsRaw);

    return res.status(200).json(new ApiResponse(200, {
        tags: finalTags,
        hasAudio,
        hasPosts,
        tagBarConfig: tagConfig,
    }, "Popular tags fetched successfully"));
});

export { getAllVideos, publishAVideo, getVideoById, updateVideo, deleteVideo, togglePublishStatus, getPopularTags };
