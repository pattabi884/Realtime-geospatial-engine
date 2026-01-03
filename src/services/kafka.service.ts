import { Producer, Consumer } from "kafkajs";
import { kafka } from "../config/kafka";
import { locationService } from "./location.service";
import { io } from "../index";
import { databaseService } from "./database.service";
export class KafkaService {
    private producer: Producer;
    private consumer: Consumer;
    private lastProcessedTimestamps = new Map<string, number>();

    constructor() {
        this.producer = kafka.producer();
        this.consumer = kafka.consumer({ 
            groupId: "location-consumer-group",
            // Heartbeat: How often we tell Kafka "I'm alive"
            heartbeatInterval: 3000, 
            // Session Timeout: If we don't speak for 30s, kick us out
            sessionTimeout: 30000 
        });
    }

    async connect() {
        try {
            await this.producer.connect();
            console.log("✅ Producer Connected");

            // RETRY LOGIC FOR CONSUMER
            let retries = 5;
            while (retries > 0) {
                try {
                    await this.consumer.connect();
                    console.log("✅ Consumer Connected");
                    break; // Success! Exit loop
                } catch (err: any) {
                    console.warn(`⚠️ Consumer connection failed. Retrying... (${retries} left)`);
                    retries--;
                    await new Promise(res => setTimeout(res, 2000)); // Wait 2s
                    if (retries === 0) throw err;
                }
            }
            
            await this.consumer.subscribe({ 
                topic: "driver-updates", 
                fromBeginning: false 
            });

            await this.runConsumer();
        } catch (error) {
            console.error("❌ Kafka Connection Error:", error);
        }
    }

    async sendLocationUpdate(driverId: string, lat: number, long: number) {
        await this.producer.send({
            topic: "driver-updates",
            messages: [
                {
                    key: driverId,
                    value: JSON.stringify({ 
                        driverId, 
                        lat, 
                        long, 
                        timestamp: Date.now() 
                    }),
                },
            ],
        });
    }

    private async runConsumer() {
        await this.consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                const rawValue = message.value?.toString();
                if (!rawValue) return;

                try {
                    const data = JSON.parse(rawValue);
                    const { driverId, lat, long, timestamp } = data;
                    const now = Date.now();

                    // GUARD 1: BACKPRESSURE
                    const lag = now - timestamp;
                    if (lag > 2000) {
                        console.warn(`⚠️ [Load Shedding] Dropped stale update for ${driverId}. Lag: ${lag}ms`);
                        return;
                    }

                    // GUARD 2: DEDUPLICATION
                    const lastSeen = this.lastProcessedTimestamps.get(driverId) || 0;
                    if (timestamp <= lastSeen) {
                        return;
                    }
                    
                    this.lastProcessedTimestamps.set(driverId, timestamp);
                    await locationService.updateLocation(driverId, lat, long);
                    console.log(`✅ [Processed] Driver ${driverId} moved to [${lat.toFixed(4)}, ${long.toFixed(4)}] (Lag: ${lag}ms)`);
                    io.emit("driver-moved", { 
                        driverId, 
                        lat, 
                        long 
                    });
                    // 3. PERSIST TO POSTGRES (Batching)
                    // We don't await this because it's fire-and-forget for the consumer
                    databaseService.addLocation(driverId, lat, long);
                    
                    console.log(`✅ [Processed] Driver ${driverId} ...`);
                    
                } catch (err) {
                    console.error("❌ Error processing message:", err);
                }
            },
        });
    }
}

export const kafkaService = new KafkaService();