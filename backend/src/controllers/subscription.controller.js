import { isValidObjectId } from "mongoose";
import { User } from "../models/user.model.js";
import { Subscription } from "../models/subscription.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const pageValues = (page, limit) => ({
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10)),
});

const toggleSubscription = asyncHandler(async (req, res) => {
    const { channelId } = req.params;
    if (!isValidObjectId(channelId)) throw new ApiError(400, "Invalid channel id");
    if (channelId === req.user._id.toString()) throw new ApiError(400, "You cannot subscribe to your own channel");
    if (!await User.exists({ _id: channelId })) throw new ApiError(404, "Channel does not exist");

    const filter = { subscriber: req.user._id, channel: channelId };
    const existingSubscription = await Subscription.findOne(filter);
    if (existingSubscription) {
        await existingSubscription.deleteOne();
        return res.status(200).json(new ApiResponse(200, { isSubscribed: false, channel: channelId }, "Channel unsubscribed successfully"));
    }

    await Subscription.create(filter);
    return res.status(201).json(new ApiResponse(201, { isSubscribed: true, channel: channelId }, "Channel subscribed successfully"));
});

const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    const { channelId } = req.params;
    if (!isValidObjectId(channelId)) throw new ApiError(400, "Invalid channel id");
    const { page, limit } = pageValues(req.query.page, req.query.limit);
    const filter = { channel: channelId };
    const [subscriptions, total] = await Promise.all([
        Subscription.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("subscriber", "fullName username avatar"),
        Subscription.countDocuments(filter),
    ]);

    return res.status(200).json(new ApiResponse(200, {
        subscribers: subscriptions.map((subscription) => ({ ...subscription.subscriber?.toObject(), subscribedAt: subscription.createdAt })),
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "Channel subscribers fetched successfully"));
});

const getSubscribedChannels = asyncHandler(async (req, res) => {
    const { subscriberId } = req.params;
    if (!isValidObjectId(subscriberId)) throw new ApiError(400, "Invalid subscriber id");
    const { page, limit } = pageValues(req.query.page, req.query.limit);
    const filter = { subscriber: subscriberId };
    const [subscriptions, total] = await Promise.all([
        Subscription.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("channel", "fullName username avatar coverImage"),
        Subscription.countDocuments(filter),
    ]);

    return res.status(200).json(new ApiResponse(200, {
        channels: subscriptions.map((subscription) => ({ ...subscription.channel?.toObject(), subscribedAt: subscription.createdAt })),
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "Subscribed channels fetched successfully"));
});

export { toggleSubscription, getUserChannelSubscribers, getSubscribedChannels };
