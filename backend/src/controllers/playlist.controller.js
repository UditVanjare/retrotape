import { isValidObjectId } from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const getOwnedPlaylist = async (playlistId, userId) => {
    if (!isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");
    const playlist = await Playlist.findOne({ _id: playlistId, owner: userId });
    if (!playlist) throw new ApiError(404, "Playlist not found or you are not allowed to change it");
    return playlist;
};

const ensureDefaultWatchLater = async (userId) => {
    if (!isValidObjectId(userId)) return null;
    let watchLater = await Playlist.findOne({ owner: userId, name: "Watch Later" });
    if (!watchLater) {
        watchLater = await Playlist.create({
            name: "Watch Later",
            description: "Default tape queue to watch later",
            owner: userId,
            videos: [],
        });
    }
    return watchLater;
};

const createPlaylist = asyncHandler(async (req, res) => {
    const name = req.body.name?.trim();
    const description = req.body.description?.trim() || "";
    if (!name) throw new ApiError(400, "Playlist name is required");

    const playlist = await Playlist.create({ name, description, owner: req.user._id });
    return res.status(201).json(new ApiResponse(201, playlist, "Playlist created successfully"));
});

const getUserPlaylists = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!isValidObjectId(userId)) throw new ApiError(400, "Invalid user id");

    await ensureDefaultWatchLater(userId);

    const playlists = await Playlist.find({ owner: userId })
        .sort({ updatedAt: -1 })
        .populate({
            path: "videos",
            select: "title thumbnail duration views owner community",
            populate: [
                { path: "owner", select: "fullName username avatar" },
                { path: "community", select: "name avatar isPrivate" },
            ],
        });
    return res.status(200).json(new ApiResponse(200, playlists, "User playlists fetched successfully"));
});

const getPlaylistById = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;
    if (!isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");

    const playlist = await Playlist.findById(playlistId)
        .populate("owner", "fullName username avatar")
        .populate({
            path: "videos",
            populate: [
                { path: "owner", select: "fullName username avatar" },
                { path: "community", select: "name avatar isPrivate" },
            ],
        });
    if (!playlist) throw new ApiError(404, "Playlist does not exist");
    return res.status(200).json(new ApiResponse(200, playlist, "Playlist fetched successfully"));
});

const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;
    const playlist = await getOwnedPlaylist(playlistId, req.user._id);
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");
    if (!await Video.exists({ _id: videoId })) throw new ApiError(404, "Video does not exist");

    if (!playlist.videos.some((id) => id.equals(videoId))) {
        playlist.videos.push(videoId);
        await playlist.save();
    }
    await playlist.populate("videos", "title thumbnail duration views owner");
    return res.status(200).json(new ApiResponse(200, playlist, "Video added to playlist"));
});

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;
    await getOwnedPlaylist(playlistId, req.user._id);
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const playlist = await Playlist.findByIdAndUpdate(playlistId, { $pull: { videos: videoId } }, { new: true })
        .populate("videos", "title thumbnail duration views owner");
    return res.status(200).json(new ApiResponse(200, playlist, "Video removed from playlist"));
});

const deletePlaylist = asyncHandler(async (req, res) => {
    const playlist = await getOwnedPlaylist(req.params.playlistId, req.user._id);
    if (playlist.name === "Watch Later") {
        throw new ApiError(400, "The default Watch Later playlist cannot be deleted");
    }
    await playlist.deleteOne();
    return res.status(200).json(new ApiResponse(200, { _id: playlist._id }, "Playlist deleted successfully"));
});

const updatePlaylist = asyncHandler(async (req, res) => {
    const playlist = await getOwnedPlaylist(req.params.playlistId, req.user._id);
    const update = {};
    if (req.body.name !== undefined) {
        const name = req.body.name?.trim();
        if (!name) throw new ApiError(400, "Playlist name cannot be empty");
        update.name = name;
    }
    if (req.body.description !== undefined) update.description = req.body.description?.trim() || "";
    if (!Object.keys(update).length) throw new ApiError(400, "Provide a name or description to update");

    Object.assign(playlist, update);
    await playlist.save();
    return res.status(200).json(new ApiResponse(200, playlist, "Playlist updated successfully"));
});

export { createPlaylist, getUserPlaylists, getPlaylistById, addVideoToPlaylist, removeVideoFromPlaylist, deletePlaylist, updatePlaylist };
