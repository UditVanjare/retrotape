import mongoose  from "mongoose";
import {DB_NAME} from "../constants.js"


const connectDB = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is not configured");
    }
    const uri = `${process.env.MONGODB_URI.replace(/\/$/, "")}/${DB_NAME}`;
    const connectionInstance = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${connectionInstance.connection.host}`);
    
}
export default connectDB
