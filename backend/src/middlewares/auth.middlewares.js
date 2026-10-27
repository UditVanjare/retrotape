import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken"
import { User } from "../models/user.model.js";


export const verifyJWT = asyncHandler(async (req,_,next)=>{
   try {
     const token = req.cookies?.accessToken ||
                   req.header("Authorization")?.replace(/^Bearer\s+/i, "")
 
     if (!token) {
         throw new ApiError(401,"Unauthorized request")
     }
 
     const decodedToken = jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
 
     const user = await User.findById(decodedToken?._id).select(
         "-password -refreshToken -avatarPublicId -coverImagePublicId"
     )
 
     if (!user) {
         throw new ApiError(401,"Invalid Access token ")
     }
     req.user = user
     next()
   } catch (error) {
    throw new ApiError(401,error?.message || "Invalid access token")
   }
});

export const optionalVerifyJWT = asyncHandler(async (req, _, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace(/^Bearer\s+/i, "");
        if (!token) {
            req.user = null;
            return next();
        }
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select(
            "-password -refreshToken -avatarPublicId -coverImagePublicId"
        );
        req.user = user || null;
        next();
    } catch {
        req.user = null;
        next();
    }
});
