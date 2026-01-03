import "reflect-metadata";
import express from "express";
import { createServer } from "http"; // <--- NEW
import { Server } from "socket.io";  // <--- NEW
import dotenv from "dotenv";
import { kafkaService } from "./services/kafka.service";
import router from "./routes";
import { AppDataSource } from "./config/data-source";
dotenv.config();

const app = express();
const httpServer = createServer(app); // <--- Wrap Express

// Configure Socket.io with CORS (allows frontend to connect)
const io = new Server(httpServer, {
    cors: {
        origin: "*", 
        methods: ["GET", "POST"]
    }
});

app.use(express.json());
app.use(express.static("public"));
app.use("/api", router);

// Export io so KafkaService can use it
export { io }; 

const startServer = async () => {
    try {
        console.log("🚀 Starting Production Backend...");
        
        // 1. Initialize Database
        await AppDataSource.initialize();
        console.log("🗄️  PostGIS Database Connected");

        // 2. Connect Kafka
        await kafkaService.connect();

        httpServer.listen(3000, () => {
             // ...
        });

    } catch (error) {
        // ...
    }
};

startServer();