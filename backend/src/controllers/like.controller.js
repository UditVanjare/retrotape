import { isValidObjectId } from "mongoose";
import { Like } from "../models/like.model.js";
import { Video } from "../models/video.model.js";
import { Comment } from "../models/comment.model.js";
import { Tweet } from "../models/tweet.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const toggleLike = async ({ id, field, model, label, userId }) => {
    if (!isValidObjectId(id)) throw new ApiError(400, `Invalid ${label} id`);
    if (!await model.exists({ _id: id })) throw new ApiError(404, `${label} does not exist`);

    const filter = { [field]: id, likedBy: userId };
    const existingLike = await Like.findOne(filter);
    if (existingLike) {
        await existingLike.deleteOne();
        return { isLiked: false, [field]: id };
    }

    await Like.create(filter);
    return { isLiked: true, [field]: id };
};

const toggleVideoLike = asyncHandler(async (req, res) => {
    const result = await toggleLike({ id: req.params.videoId, field: "video", model: Video, label: "Video", userId: req.user._id });
    return res.status(200).json(new ApiResponse(200, result, result.isLiked ? "Video liked" : "Video unliked"));
});

const toggleCommentLike = asyncHandler(async (req, res) => {
    const result = await toggleLike({ id: req.params.commentId, field: "comment", model: Comment, label: "Comment", userId: req.user._id });
    return res.status(200).json(new ApiResponse(200, result, result.isLiked ? "Comment liked" : "Comment unliked"));
});

const toggleTweetLike = asyncHandler(async (req, res) => {
    const result = await toggleLike({ id: req.params.tweetId, field: "tweet", model: Tweet, label: "Tweet", userId: req.user._id });
    return res.status(200).json(new ApiResponse(200, result, result.isLiked ? "Tweet liked" : "Tweet unliked"));
});

const getLikedVideos = asyncHandler(async (req, res) => {
    const { communityId } = req.query;
    const likes = await Like.find({ likedBy: req.user._id, video: { $ne: null } })
        .sort({ createdAt: -1 })
        .populate({
            path: "video",
            populate: [
                { path: "owner", select: "fullName username avatar" },
                { path: "community", select: "name avatar isPrivate" },
            ],
        });

    let videos = likes.filter((like) => like.video).map((like) => ({ ...like.video.toObject(), likedAt: like.createdAt }));

    if (communityId && isValidObjectId(communityId)) {
        videos = videos.filter((v) => (v.community?._id || v.community)?.toString() === communityId);
    } else if (communityId === "null" || communityId === "central") {
        videos = videos.filter((v) => !(v.community?._id || v.community));
    }

    return res.status(200).json(new ApiResponse(200, videos, "Liked videos fetched successfully"));
});

export { toggleCommentLike, toggleTweetLike, toggleVideoLike, getLikedVideos };
