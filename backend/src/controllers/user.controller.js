import mongoose, { isValidObjectId } from "mongoose";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import { Playlist } from "../models/playlist.model.js";
import { deleteFromCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const safeUserFields = "-password -refreshToken -avatarPublicId -coverImagePublicId";
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
};

const generateAccessAndRefreshTokens = async (userOrId) => {
    const user = (userOrId && typeof userOrId.generateAccessToken === "function")
        ? userOrId
        : await User.findById(userOrId);
    if (!user) throw new ApiError(404, "User does not exist");
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
};

const sanitizeUser = (userDoc) => {
    const user = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
    delete user.password;
    delete user.refreshToken;
    delete user.avatarPublicId;
    delete user.coverImagePublicId;
    return user;
};

const registerUser = asyncHandler(async (req, res) => {
    const fullName = req.body.fullName?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const username = req.body.username?.trim().toLowerCase();
    const { password } = req.body;
    if (!fullName || !email || !username || !password) throw new ApiError(400, "Full name, email, username, and password are required");

    const existingUser = await User.findOne({ $or: [{ username }, { email }] }).lean();
    if (existingUser) throw new ApiError(409, "A user with this email or username already exists");
    const avatarPath = req.files?.avatar?.[0]?.path;
    const coverImagePath = req.files?.coverImage?.[0]?.path;
    if (!avatarPath) throw new ApiError(400, "Avatar file is required");

    const [avatar, coverImage] = await Promise.all([uploadOnCloudinary(avatarPath), uploadOnCloudinary(coverImagePath)]);
    if (!avatar) {
        if (coverImage?.public_id) await deleteFromCloudinary(coverImage.public_id, "image");
        throw new ApiError(502, "Unable to upload avatar");
    }
    const user = await User.create({
        fullName, email, username, password,
        avatar: avatar.secure_url || avatar.url,
        avatarPublicId: avatar.public_id || "",
        coverImage: coverImage?.secure_url || coverImage?.url || "",
        coverImagePublicId: coverImage?.public_id || "",
    });

    // Automatically create default Watch Later playlist asynchronously
    Playlist.create({
        name: "Watch Later",
        description: "Default tape queue to watch later",
        owner: user._id,
        videos: [],
    }).catch((e) => console.warn("Watch later playlist creation error:", e));

    return res.status(201).json(new ApiResponse(201, sanitizeUser(user), "User registered successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    const username = req.body.username?.trim().toLowerCase();
    const { password } = req.body;
    if (!email && !username) throw new ApiError(400, "Username or email is required");
    if (!password) throw new ApiError(400, "Password is required");

    const user = await User.findOne({ $or: [{ username }, { email }] });
    if (!user || !await user.isPasswordCorrect(password)) throw new ApiError(401, "Invalid credentials");
    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user);
    return res.status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(new ApiResponse(200, { user: sanitizeUser(user), accessToken, refreshToken }, "User logged in successfully"));
});

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, { $unset: { refreshToken: 1 } });
    return res.status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incomingRefreshToken) throw new ApiError(401, "Refresh token is required");
    let decodedToken;
    try {
        decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
    } catch {
        throw new ApiError(401, "Invalid or expired refresh token");
    }
    const user = await User.findById(decodedToken?._id);
    if (!user || incomingRefreshToken !== user.refreshToken) throw new ApiError(401, "Invalid or expired refresh token");

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);
    return res.status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(new ApiResponse(200, { accessToken, refreshToken }, "Access token refreshed successfully"));
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) throw new ApiError(400, "Old and new passwords are required");
    const user = await User.findById(req.user._id);
    if (!user || !await user.isPasswordCorrect(oldPassword)) throw new ApiError(400, "Old password is incorrect");
    user.password = newPassword;
    await user.save();
    return res.status(200).json(new ApiResponse(200, {}, "Password changed successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200).json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

const updateAccount = asyncHandler(async (req, res) => {
    const fullName = req.body.fullName?.trim();
    const email = req.body.email?.trim().toLowerCase();
    if (!fullName || !email) throw new ApiError(400, "Full name and email are required");
    const duplicate = await User.exists({ email, _id: { $ne: req.user._id } });
    if (duplicate) throw new ApiError(409, "Email is already in use");
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { fullName, email } }, { new: true, runValidators: true }).select(safeUserFields);
    return res.status(200).json(new ApiResponse(200, user, "Account details updated successfully"));
});

const updateUserAvatar = asyncHandler(async (req, res) => {
    if (!req.file?.path) throw new ApiError(400, "Avatar file is required");
    const avatar = await uploadOnCloudinary(req.file.path);
    if (!avatar) throw new ApiError(502, "Unable to upload avatar");
    const oldUser = await User.findById(req.user._id).select("avatarPublicId");
    const user = await User.findByIdAndUpdate(req.user._id, {
        $set: { avatar: avatar.secure_url || avatar.url, avatarPublicId: avatar.public_id || "" },
    }, { new: true }).select(safeUserFields);
    await deleteFromCloudinary(oldUser?.avatarPublicId, "image");
    return res.status(200).json(new ApiResponse(200, user, "Avatar changed successfully"));
});

const updateUserCoverImage = asyncHandler(async (req, res) => {
    if (!req.file?.path) throw new ApiError(400, "Cover image file is required");
    const coverImage = await uploadOnCloudinary(req.file.path);
    if (!coverImage) throw new ApiError(502, "Unable to upload cover image");
    const oldUser = await User.findById(req.user._id).select("coverImagePublicId");
    const user = await User.findByIdAndUpdate(req.user._id, {
        $set: { coverImage: coverImage.secure_url || coverImage.url, coverImagePublicId: coverImage.public_id || "" },
    }, { new: true }).select(safeUserFields);
    await deleteFromCloudinary(oldUser?.coverImagePublicId, "image");
    return res.status(200).json(new ApiResponse(200, user, "Cover image changed successfully"));
});

const getUserChannelProfile = asyncHandler(async (req, res) => {
    const username = req.params.username?.trim().toLowerCase();
    if (!username) throw new ApiError(400, "Username is required");
    const currentUserId = req.user?._id ? new mongoose.Types.ObjectId(req.user._id) : null;
    const channel = await User.aggregate([
        { $match: { username } },
        { $lookup: { from: "subscriptions", localField: "_id", foreignField: "channel", as: "subscribers" } },
        { $lookup: { from: "subscriptions", localField: "_id", foreignField: "subscriber", as: "subscribedTo" } },
        { $addFields: {
            subscriberCount: { $size: "$subscribers" },
            channelSubscribedToCount: { $size: "$subscribedTo" },
            isSubscribed: currentUserId ? { $in: [currentUserId, "$subscribers.subscriber"] } : false,
        } },
        { $project: {
            fullName: 1, username: 1, subscriberCount: 1, channelSubscribedToCount: 1,
            isSubscribed: 1, avatar: 1, coverImage: 1, createdAt: 1,
        } },
    ]);
    if (!channel.length) throw new ApiError(404, "Channel does not exist");
    return res.status(200).json(new ApiResponse(200, channel[0], "Channel profile fetched successfully"));
});

const getWatchHistory = asyncHandler(async (req, res) => {
    const { communityId } = req.query;
    const videoPipeline = [
        { $lookup: { from: "users", localField: "owner", foreignField: "_id", as: "owner", pipeline: [
            { $project: { fullName: 1, username: 1, avatar: 1 } },
        ] } },
        { $addFields: { owner: { $first: "$owner" } } },
        { $lookup: { from: "communities", localField: "community", foreignField: "_id", as: "community", pipeline: [
            { $project: { name: 1, avatar: 1, isPrivate: 1 } },
        ] } },
        { $addFields: { community: { $first: "$community" } } },
    ];

    if (communityId && isValidObjectId(communityId)) {
        videoPipeline.unshift({ $match: { community: new mongoose.Types.ObjectId(communityId) } });
    } else if (communityId === "null" || communityId === "central") {
        videoPipeline.unshift({ $match: { $or: [{ community: null }, { community: { $exists: false } }] } });
    }

    const user = await User.aggregate([
        { $match: { _id: new mongoose.Types.ObjectId(req.user._id) } },
        { $lookup: {
            from: "videos", localField: "watchHistory", foreignField: "_id", as: "watchHistory",
            pipeline: videoPipeline,
        } },
    ]);
    return res.status(200).json(new ApiResponse(200, user[0]?.watchHistory || [], "Watch history fetched successfully"));
});

const clearWatchHistory = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(req.user._id, {
        $set: { watchHistory: [] },
    });
    return res.status(200).json(new ApiResponse(200, [], "Watch history cleared successfully"));
});

const removeFromWatchHistory = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    await User.findByIdAndUpdate(req.user._id, {
        $pull: { watchHistory: new mongoose.Types.ObjectId(videoId) },
    });
    return res.status(200).json(new ApiResponse(200, {}, "Video removed from watch history successfully"));
});

export {
    registerUser, loginUser, logoutUser, refreshAccessToken, changeCurrentPassword,
    getCurrentUser, updateAccount, updateUserAvatar, updateUserCoverImage,
    getUserChannelProfile, getWatchHistory, clearWatchHistory, removeFromWatchHistory,
};
