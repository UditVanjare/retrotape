import mongoose, { Schema } from "mongoose";
import crypto from "crypto";

const communitySchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            index: true,
        },
        description: {
            type: String,
            trim: true,
            default: "",
        },
        avatar: {
            type: String,
            default: "",
        },
        isPrivate: {
            type: Boolean,
            default: false,
        },
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        admins: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        members: [
            {
                type: Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        joinRequests: [
            {
                user: {
                    type: Schema.Types.ObjectId,
                    ref: "User",
                    required: true,
                },
                status: {
                    type: String,
                    enum: ["pending", "approved", "rejected"],
                    default: "pending",
                },
                createdAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
        inviteCode: {
            type: String,
            unique: true,
            default: () => crypto.randomBytes(6).toString("hex"),
        },
        tagBarConfig: {
            mode: {
                type: String,
                enum: ["hybrid", "curated", "auto"],
                default: "hybrid",
            },
            maxTags: {
                type: Number,
                default: 10,
                min: 1,
                max: 50,
            },
            customTags: {
                type: [String],
                default: [],
            },
            showAudioFilter: {
                type: Boolean,
                default: true,
            },
            showPostsFilter: {
                type: Boolean,
                default: true,
            },
        },
    },
    { timestamps: true }
);

export const Community = mongoose.model("Community", communitySchema);
