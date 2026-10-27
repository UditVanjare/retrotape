import mongoose, {Schema} from "mongoose";

const tweetSchema = new Schema(
    {
        content:{
            type : String,
            required : true
        },
        owner : {
            type : Schema.Types.ObjectId,
            ref :  "User"
        },
        community: {
            type: Schema.Types.ObjectId,
            ref: "Community",
            default: null,
            index: true,
        },
    },
    { timestamps : true }
)

export const Tweet = mongoose.model("Tweet",tweetSchema )