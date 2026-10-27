import "dotenv/config";
import connectDB from "./db/index.js";
import { app } from "./app.js";

const port = Number(process.env.PORT) || 8000;

try {
    await connectDB();
    const server = app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
    server.on("error", (error) => console.error("Server error:", error));
} catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exitCode = 1;
}
