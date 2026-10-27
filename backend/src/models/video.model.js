import mongoose, { Schema } from "mongoose";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const videoSchema = new Schema(
    {
        videoFile: { type: String, required: true, trim: true },
        videoFilePublicId: { type: String, default: "" },
        thumbnail: { type: String, required: true, trim: true },
        thumbnailPublicId: { type: String, default: "" },
        title: { type: String, required: true, trim: true, index: true },
        description: { type: String, required: true, trim: true },
        mediaType: { type: String, enum: ["video", "audio", "post"], default: "video", index: true },
        duration: { type: Number, required: true, min: 0 },
        views: { type: Number, default: 0, min: 0 },
        isPublished: { type: Boolean, default: true },
        tags: [{ type: String, trim: true, lowercase: true, index: true }],
        owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        community: {
            type: Schema.Types.ObjectId,
            ref: "Community",
            default: null,
            index: true,
        },
    },
    { timestamps: true }
);

videoSchema.index({ community: 1, isPublished: 1, createdAt: -1 });
videoSchema.index({ isPublished: 1, mediaType: 1, createdAt: -1 });
videoSchema.index({ owner: 1, isPublished: 1, createdAt: -1 });
videoSchema.index({ tags: 1, isPublished: 1, createdAt: -1 });

videoSchema.plugin(mongooseAggregatePaginate);

export const Video = mongoose.model("Video", videoSchema);
