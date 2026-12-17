
import app from "./app";
import { connectMongoDB } from "./config/mongodb";
import { getJwtSecret } from "./config/jwt";

const PORT = 3000;

const startServer = async () => {
    try {
        getJwtSecret();

        // Connect to MongoDB first
        await connectMongoDB();

        // Start Express server
        const server = app.listen(PORT, () => {
            console.log(`Spotify Backend running on port ${PORT}`);
        });

        // Graceful shutdown
        process.on("SIGTERM", () => {
            console.log("Shutdown signal received");

            server.close(() => {
                console.log("Spotify server closed");
                process.exit(0);
            });
        });

        process.on("SIGINT", () => {
            console.log("Server shutting down...");

            server.close(() => {
                console.log("Spotify server closed");
                process.exit(0);
            });
        });

    } catch (error) {
        console.error("Unable to start server:", error);
        process.exit(1);
    }
};

startServer();
