import { isValidObjectId } from "mongoose";
import { Tweet } from "../models/tweet.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getPage = (page, limit) => ({
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10)),
});

const createTweet = asyncHandler(async (req, res) => {
    const content = req.body.content?.trim();
    const { communityId } = req.body;
    if (!content) throw new ApiError(400, "Tweet content is required");

    let community = null;
    if (communityId && isValidObjectId(communityId)) {
        community = communityId;
    }

    const tweet = await Tweet.create({
        content,
        owner: req.user._id,
        community,
    });
    await tweet.populate("owner", "fullName username avatar");
    return res.status(201).json(new ApiResponse(201, tweet, "Tweet created successfully"));
});

const getUserTweets = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!isValidObjectId(userId)) throw new ApiError(400, "Invalid user id");
    if (!await User.exists({ _id: userId })) throw new ApiError(404, "User does not exist");
    const { page, limit } = getPage(req.query.page, req.query.limit);
    const { communityId } = req.query;
    const filter = { owner: userId };

    if (communityId && isValidObjectId(communityId)) {
        filter.community = communityId;
    } else if (communityId !== "all") {
        filter.community = null;
    }

    const [tweets, total] = await Promise.all([
        Tweet.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("owner", "fullName username avatar"),
        Tweet.countDocuments(filter),
    ]);

    return res.status(200).json(new ApiResponse(200, {
        tweets,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "User tweets fetched successfully"));
});

const updateTweet = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;
    const content = req.body.content?.trim();
    if (!isValidObjectId(tweetId)) throw new ApiError(400, "Invalid tweet id");
    if (!content) throw new ApiError(400, "Tweet content is required");

    const tweet = await Tweet.findOneAndUpdate({ _id: tweetId, owner: req.user._id }, { $set: { content } }, { new: true })
        .populate("owner", "fullName username avatar");
    if (!tweet) throw new ApiError(404, "Tweet not found or you are not allowed to edit it");
    return res.status(200).json(new ApiResponse(200, tweet, "Tweet updated successfully"));
});

const getAllTweets = asyncHandler(async (req, res) => {
    const { page, limit } = getPage(req.query.page, req.query.limit || 30);
    const { communityId } = req.query;

    const filter = {};
    if (communityId && isValidObjectId(communityId)) {
        filter.community = communityId;
    } else if (communityId !== "all") {
        filter.community = null;
    }

    const [tweets, total] = await Promise.all([
        Tweet.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("owner", "fullName username avatar"),
        Tweet.countDocuments(filter),
    ]);

    return res.status(200).json(new ApiResponse(200, {
        tweets,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "Community tweets fetched successfully"));
});

const deleteTweet = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;
    if (!isValidObjectId(tweetId)) throw new ApiError(400, "Invalid tweet id");

    const tweet = await Tweet.findOneAndDelete({ _id: tweetId, owner: req.user._id });
    if (!tweet) throw new ApiError(404, "Tweet not found or you are not allowed to delete it");

    return res.status(200).json(new ApiResponse(200, {}, "Tweet deleted successfully"));
});

export { createTweet, getUserTweets, getAllTweets, updateTweet, deleteTweet };

