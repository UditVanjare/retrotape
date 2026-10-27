import {v2 as cloudinary } from "cloudinary";
import fs from "fs/promises"


cloudinary.config({ 
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET

})

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if (!localFilePath) return null 
        const response = await cloudinary.uploader.upload(localFilePath,{
            resource_type : "auto"
        })
        return response 
    } catch (error) {
        return null ;
    } finally {
        if (localFilePath) {
            await fs.unlink(localFilePath).catch(() => undefined);
        }
    }
}

const deleteFromCloudinary = async (publicId, resourceType = "image") => {
    if (!publicId) return;
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }).catch(() => undefined);
};

const uplodeOnCloudinary = uploadOnCloudinary;

export { uploadOnCloudinary, uplodeOnCloudinary, deleteFromCloudinary }
