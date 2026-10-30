import { isValidObjectId } from "mongoose";
import { Community } from "../models/community.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

// Helper to check admin status
const isUserAdmin = (community, userId) => {
    if (!community || !userId) return false;
    const uid = userId.toString();
    const isOwner = community.owner?.toString() === uid;
    const isAdmin = (community.admins || []).some((a) => (a._id || a).toString() === uid);
    return isOwner || isAdmin;
};

// 1. Create a new Community
const createCommunity = asyncHandler(async (req, res) => {
    const name = req.body.name?.trim();
    const description = req.body.description?.trim() || "";
    const isPrivate = req.body.isPrivate === "true" || req.body.isPrivate === true;

    if (!name) throw new ApiError(400, "Community name is required");

    const existing = await Community.findOne({ name: { $regex: new RegExp(`^${name}$`, "i") } });
    if (existing) throw new ApiError(409, "A community with this name already exists");

    let avatarUrl = "";
    if (req.file?.path) {
        const uploadResult = await uploadOnCloudinary(req.file.path);
        if (uploadResult?.url || uploadResult?.secure_url) {
            avatarUrl = uploadResult.secure_url || uploadResult.url;
        }
    } else if (req.body.avatar?.trim()) {
        avatarUrl = req.body.avatar.trim();
    }

    const userId = req.user._id;
    const community = await Community.create({
        name,
        description,
        avatar: avatarUrl,
        isPrivate,
        owner: userId,
        admins: [userId],
        members: [userId],
    });

    await community.populate("owner", "fullName username avatar");

    const obj = community.toObject();
    obj.membersCount = 1;
    obj.isAdmin = true;
    obj.isOwner = true;
    obj.pendingRequestsCount = 0;

    return res.status(201).json(new ApiResponse(201, obj, "Community created successfully"));
});

// 2. Get User's Joined Communities
const getUserCommunities = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const communities = await Community.find({ members: userId })
        .populate("owner", "fullName username avatar")
        .sort({ updatedAt: -1 });

    const formatted = communities.map((c) => {
        const obj = c.toObject();
        obj.membersCount = c.members?.length || 0;
        obj.isAdmin = isUserAdmin(c, userId);
        obj.isOwner = c.owner?._id?.toString() === userId.toString();
        obj.pendingRequestsCount = obj.isAdmin
            ? (c.joinRequests || []).filter((r) => r.status === "pending").length
            : 0;
        return obj;
    });

    return res.status(200).json(new ApiResponse(200, formatted, "User communities fetched successfully"));
});

// 3. Search / Discover all communities
const getAllCommunities = asyncHandler(async (req, res) => {
    const { q } = req.query;
    const filter = {};
    if (q?.trim()) {
        filter.$or = [
            { name: { $regex: q.trim(), $options: "i" } },
            { description: { $regex: q.trim(), $options: "i" } },
        ];
    }

    const currentUserId = req.user?._id?.toString();

    const communities = await Community.find(filter)
        .populate("owner", "fullName username avatar")
        .sort({ createdAt: -1 })
        .limit(50);

    const formatted = communities.map((c) => {
        const obj = c.toObject();
        obj.membersCount = c.members?.length || 0;
        obj.isMember = currentUserId
            ? (c.members || []).some((m) => (m._id || m).toString() === currentUserId)
            : false;
        obj.isAdmin = currentUserId ? isUserAdmin(c, currentUserId) : false;
        const pendingReq = currentUserId
            ? (c.joinRequests || []).find((r) => (r.user?._id || r.user).toString() === currentUserId && r.status === "pending")
            : null;
        obj.isPending = Boolean(pendingReq);
        delete obj.joinRequests; // protect privacy in public list
        return obj;
    });

    return res.status(200).json(new ApiResponse(200, formatted, "Communities retrieved successfully"));
});

// 4. Get Single Community Details
const getCommunityById = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");

    const community = await Community.findById(communityId)
        .populate("owner", "fullName username avatar")
        .populate("admins", "fullName username avatar");

    if (!community) throw new ApiError(404, "Community not found");

    const currentUserId = req.user?._id?.toString();
    const obj = community.toObject();
    obj.membersCount = community.members?.length || 0;
    obj.isMember = currentUserId
        ? (community.members || []).some((m) => (m._id || m).toString() === currentUserId)
        : false;
    obj.isAdmin = currentUserId ? isUserAdmin(community, currentUserId) : false;
    const pendingReq = currentUserId
        ? (community.joinRequests || []).find((r) => (r.user?._id || r.user).toString() === currentUserId && r.status === "pending")
        : null;
    obj.isPending = Boolean(pendingReq);

    // Only expose join requests to admins
    if (!obj.isAdmin) {
        delete obj.joinRequests;
    }

    return res.status(200).json(new ApiResponse(200, obj, "Community details fetched successfully"));
});

// 5. Join or Request to Join Community
const joinCommunity = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");

    const community = await Community.findById(communityId);
    if (!community) throw new ApiError(404, "Community not found");

    const userId = req.user._id;
    const isMember = community.members.some((m) => m.toString() === userId.toString());
    if (isMember) {
        return res.status(200).json(new ApiResponse(200, { status: "joined" }, "You are already a member of this community"));
    }

    if (community.isPrivate) {
        // Check for existing pending request
        const existingReq = community.joinRequests.find(
            (r) => r.user.toString() === userId.toString() && r.status === "pending"
        );
        if (existingReq) {
            return res.status(200).json(new ApiResponse(200, { status: "pending" }, "Your join request is already pending approval"));
        }

        community.joinRequests.push({
            user: userId,
            status: "pending",
            createdAt: new Date(),
        });
        await community.save();

        return res.status(200).json(new ApiResponse(200, { status: "pending" }, "Join request submitted! The community admin will review your request."));
    }

    // Public community -> join immediately
    community.members.push(userId);
    await community.save();

    return res.status(200).json(new ApiResponse(200, { status: "joined", community }, "Joined community successfully"));
});

// 6. Join via Invite Link / Code (Instant join even for private communities)
const joinByInvite = asyncHandler(async (req, res) => {
    const inviteCode = req.params.inviteCode || req.body.inviteCode;
    if (!inviteCode?.trim()) throw new ApiError(400, "Invite code is required");

    const community = await Community.findOne({ inviteCode: inviteCode.trim() });
    if (!community) throw new ApiError(404, "Invalid or expired invite link");

    const userId = req.user._id;
    const isMember = community.members.some((m) => m.toString() === userId.toString());
    if (!isMember) {
        community.members.push(userId);
        // Mark any pending request as approved
        const reqIndex = community.joinRequests.findIndex(
            (r) => r.user.toString() === userId.toString() && r.status === "pending"
        );
        if (reqIndex !== -1) {
            community.joinRequests[reqIndex].status = "approved";
        }
        await community.save();
    }

    await community.populate("owner", "fullName username avatar");

    return res.status(200).json(new ApiResponse(200, community, "Successfully joined community via invite link!"));
});

// 7. Get Pending Join Requests (Admin Only)
const getPendingRequests = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");

    const community = await Community.findById(communityId)
        .populate("joinRequests.user", "fullName username avatar email");
    if (!community) throw new ApiError(404, "Community not found");

    if (!isUserAdmin(community, req.user._id)) {
        throw new ApiError(403, "Only community admins can view join requests");
    }

    const pending = (community.joinRequests || []).filter((r) => r.status === "pending");

    return res.status(200).json(new ApiResponse(200, pending, "Pending join requests fetched successfully"));
});

// 8. Handle Join Request (Approve or Reject - Admin Only)
const handleJoinRequest = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    const { requestId, action } = req.body;

    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");
    if (!requestId || !["approve", "reject"].includes(action)) {
        throw new ApiError(400, "Valid requestId and action ('approve' or 'reject') are required");
    }

    const community = await Community.findById(communityId);
    if (!community) throw new ApiError(404, "Community not found");

    if (!isUserAdmin(community, req.user._id)) {
        throw new ApiError(403, "Only community admins can approve or reject join requests");
    }

    const targetReq = community.joinRequests.id(requestId);
    if (!targetReq) throw new ApiError(404, "Join request not found");

    if (action === "approve") {
        targetReq.status = "approved";
        const reqUserId = targetReq.user;
        if (!community.members.some((m) => m.toString() === reqUserId.toString())) {
            community.members.push(reqUserId);
        }
    } else {
        targetReq.status = "rejected";
    }

    await community.save();

    return res.status(200).json(new ApiResponse(200, { requestId, action, status: targetReq.status }, `Join request ${action}d successfully`));
});

// 9. Get Community Members
const getCommunityMembers = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");

    const community = await Community.findById(communityId)
        .populate("members", "fullName username avatar")
        .populate("owner", "fullName username avatar")
        .populate("admins", "fullName username avatar");

    if (!community) throw new ApiError(404, "Community not found");

    const ownerId = community.owner?._id?.toString();
    const adminIds = new Set((community.admins || []).map((a) => (a._id || a).toString()));

    const membersWithRoles = (community.members || []).map((m) => {
        const mObj = m.toObject();
        const mId = mObj._id.toString();
        mObj.isOwner = mId === ownerId;
        mObj.isAdmin = adminIds.has(mId);
        return mObj;
    });

    return res.status(200).json(new ApiResponse(200, membersWithRoles, "Community members fetched successfully"));
});

// 10. Remove Member from Community (Admin Only)
const removeMember = asyncHandler(async (req, res) => {
    const { communityId, userId } = req.params;
    if (!isValidObjectId(communityId) || !isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid community or user id");
    }

    const community = await Community.findById(communityId);
    if (!community) throw new ApiError(404, "Community not found");

    if (!isUserAdmin(community, req.user._id)) {
        throw new ApiError(403, "Only community admins can remove members");
    }

    if (community.owner.toString() === userId) {
        throw new ApiError(400, "Cannot remove the community owner");
    }

    community.members = community.members.filter((m) => m.toString() !== userId);
    community.admins = community.admins.filter((a) => a.toString() !== userId);
    await community.save();

    return res.status(200).json(new ApiResponse(200, {}, "Member removed successfully"));
});

// 11. Update Community Details (Admin Only)
const updateCommunity = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");

    const community = await Community.findById(communityId);
    if (!community) throw new ApiError(404, "Community not found");

    if (!isUserAdmin(community, req.user._id)) {
        throw new ApiError(403, "Only community admins can update community settings");
    }

    const { name, description, isPrivate, tagBarConfig } = req.body;
    if (name?.trim()) community.name = name.trim();
    if (typeof description === "string") community.description = description.trim();
    if (isPrivate !== undefined) {
        community.isPrivate = isPrivate === "true" || isPrivate === true;
    }

    if (tagBarConfig !== undefined) {
        let parsedConfig = tagBarConfig;
        if (typeof parsedConfig === "string") {
            try {
                parsedConfig = JSON.parse(parsedConfig);
            } catch (e) {
                parsedConfig = null;
            }
        }
        if (parsedConfig && typeof parsedConfig === "object") {
            if (!community.tagBarConfig) community.tagBarConfig = {};
            if (["hybrid", "curated", "auto"].includes(parsedConfig.mode)) {
                community.tagBarConfig.mode = parsedConfig.mode;
            }
            if (parsedConfig.maxTags !== undefined) {
                const num = Number.parseInt(parsedConfig.maxTags, 10);
                if (!Number.isNaN(num) && num >= 1 && num <= 50) {
                    community.tagBarConfig.maxTags = num;
                }
            }
            if (Array.isArray(parsedConfig.customTags)) {
                community.tagBarConfig.customTags = [
                    ...new Set(
                        parsedConfig.customTags
                            .map((t) => String(t).replace(/^[#/]+/, "").trim().toLowerCase())
                            .filter((t) => t.length > 0 && t.length <= 40)
                    ),
                ];
            }
            if (parsedConfig.showAudioFilter !== undefined) {
                community.tagBarConfig.showAudioFilter = parsedConfig.showAudioFilter === true || parsedConfig.showAudioFilter === "true";
            }
            if (parsedConfig.showPostsFilter !== undefined) {
                community.tagBarConfig.showPostsFilter = parsedConfig.showPostsFilter === true || parsedConfig.showPostsFilter === "true";
            }
        }
    }

    if (req.file?.path) {
        const uploadResult = await uploadOnCloudinary(req.file.path);
        if (uploadResult?.url || uploadResult?.secure_url) {
            community.avatar = uploadResult.secure_url || uploadResult.url;
        }
    }

    await community.save();
    await community.populate("owner", "fullName username avatar");

    return res.status(200).json(new ApiResponse(200, community, "Community updated successfully"));
});

// 12. Delete Community (Owner Only)
const deleteCommunity = asyncHandler(async (req, res) => {
    const { communityId } = req.params;
    if (!isValidObjectId(communityId)) throw new ApiError(400, "Invalid community id");

    const community = await Community.findById(communityId);
    if (!community) throw new ApiError(404, "Community not found");

    if (community.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "Only the community creator/owner can delete this community");
    }

    await Community.findByIdAndDelete(communityId);
    return res.status(200).json(new ApiResponse(200, {}, "Community deleted successfully"));
});

export {
    createCommunity,
    getUserCommunities,
    getAllCommunities,
    getCommunityById,
    joinCommunity,
    joinByInvite,
    getPendingRequests,
    handleJoinRequest,
    getCommunityMembers,
    removeMember,
    updateCommunity,
    deleteCommunity,
};
