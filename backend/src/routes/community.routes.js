import { Router } from "express";
import {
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
} from "../controllers/community.controller.js";
import { upload } from "../middlewares/multer.middlewares.js";
import { verifyJWT, optionalVerifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router();

// Base routes
router.route("/")
    .get(optionalVerifyJWT, getAllCommunities)
    .post(verifyJWT, upload.single("avatar"), createCommunity);

// Current user's communities
router.route("/user").get(verifyJWT, getUserCommunities);

// Join by invite code/link
router.route("/invite/:inviteCode").post(verifyJWT, joinByInvite);

// Single community routes
router.route("/:communityId")
    .get(optionalVerifyJWT, getCommunityById)
    .patch(verifyJWT, upload.single("avatar"), updateCommunity)
    .delete(verifyJWT, deleteCommunity);

// Join / request to join
router.route("/:communityId/join").post(verifyJWT, joinCommunity);

// Admin: join requests
router.route("/:communityId/requests")
    .get(verifyJWT, getPendingRequests)
    .post(verifyJWT, handleJoinRequest);

// Members management
router.route("/:communityId/members")
    .get(optionalVerifyJWT, getCommunityMembers);

router.route("/:communityId/members/:userId")
    .delete(verifyJWT, removeMember);

export default router;
