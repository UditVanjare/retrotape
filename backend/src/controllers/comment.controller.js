import { isValidObjectId } from "mongoose";
import { Comment } from "../models/comment.model.js";
import { Video } from "../models/video.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const pagination = (page, limit) => ({
    page: Math.max(1, Number.parseInt(page, 10) || 1),
    limit: Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10)),
});

const getVideoComments = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const { page, limit } = pagination(req.query.page, req.query.limit);
    
    const [comments, total] = await Promise.all([
        Comment.find({ video: videoId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate("owner", "fullName username avatar"),
        Comment.countDocuments({ video: videoId }),
    ]);

    return res.status(200).json(new ApiResponse(200, {
        comments,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    }, "Video comments fetched successfully"));
});

const addComment = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const content = req.body.content?.trim();

    if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");
    if (!content) throw new ApiError(400, "Comment content is required");
    if (!await Video.exists({ _id: videoId })) throw new ApiError(404, "Video does not exist");

    const comment = await Comment.create({ content, video: videoId, owner: req.user._id });
    await comment.populate("owner", "fullName username avatar");

    return res.status(201).json(new ApiResponse(201, comment, "Comment added successfully"));
});

const updateComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const content = req.body.content?.trim();

    if (!isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment id");
    if (!content) throw new ApiError(400, "Comment content is required");

    const comment = await Comment.findOneAndUpdate(
        { _id: commentId, owner: req.user._id },
        { $set: { content } },
        { new: true }
    ).populate("owner", "fullName username avatar");

    if (!comment) throw new ApiError(404, "Comment not found or you are not allowed to edit it");
    return res.status(200).json(new ApiResponse(200, comment, "Comment updated successfully"));
});

const deleteComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    if (!isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment id");

    const comment = await Comment.findOneAndDelete({ _id: commentId, owner: req.user._id });
    if (!comment) throw new ApiError(404, "Comment not found or you are not allowed to delete it");

    return res.status(200).json(new ApiResponse(200, { _id: commentId }, "Comment deleted successfully"));
});

export { getVideoComments, addComment, updateComment, deleteComment };
