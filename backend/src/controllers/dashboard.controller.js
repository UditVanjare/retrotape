import { isValidObjectId } from "mongoose";
import { Video } from "../models/video.model.js";
import { Subscription } from "../models/subscription.model.js";
import { Like } from "../models/like.model.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const pageValues = (page, limit) => ({
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10)),
});

const getChannelStats = asyncHandler(async (req, res) => {
    const { communityId } = req.query;
    const filter = { owner: req.user._id };
    if (communityId && isValidObjectId(communityId)) {
        filter.community = communityId;
    } else if (communityId !== "all") {
        filter.community = null;
    }

    const videos = await Video.find(filter).select("_id views").lean();
    const videoIds = videos.map((video) => video._id);
    const [totalSubscribers, totalLikes] = await Promise.all([
        Subscription.countDocuments({ channel: req.user._id }),
        videoIds.length ? Like.countDocuments({ video: { $in: videoIds } }) : 0,
    ]);

    const stats = {
        totalVideos: videos.length,
        totalViews: videos.reduce((sum, video) => sum + video.views, 0),
        totalSubscribers,
        totalLikes,
    };
    return res.status(200).json(new ApiResponse(200, stats, "Channel stats fetched successfully"));
});

const getChannelVideos = asyncHandler(async (req, res) => {
    const { page, limit } = pageValues(req.query.page, req.query.limit);
    const { communityId } = req.query;
    const filter = { owner: req.user._id };
    if (communityId && isValidObjectId(communityId)) {
        filter.community = communityId;
    } else if (communityId !== "all") {
        filter.community = null;
    }

    const [videos, total] = await Promise.all([
        Video.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
        Video.countDocuments(filter),
    ]);
    return res.status(200).json(new ApiResponse(200, {
        videos,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "Channel videos fetched successfully"));
});

export { getChannelStats, getChannelVideos };
