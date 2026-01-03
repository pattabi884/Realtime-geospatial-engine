import { kafka } from "./config/kafka";

async function initKafka() {
    const admin = kafka.admin();
    console.log("⏳ Connecting to Kafka Admin...");
    await admin.connect();
    console.log("✅ Admin Connected!");

    console.log("🔧 Creating Topics...");
    
    // We create the 'driver-updates' topic explicitly
    await admin.createTopics({
        topics: [{
            topic: "driver-updates",
            numPartitions: 2, // Allows 2 consumers to work in parallel
            replicationFactor: 1, // Local dev only needs 1 copy
            configEntries: [
                {
                    // CRITICAL: Log Compaction
                    // Keeps only the latest value for each Key (Driver ID).
                    // This prevents the disk from filling up with old locations.
                    name: "cleanup.policy",
                    value: "compact" 
                },
                {
                    name: "retention.ms",
                    value: "604800000" // 7 days (fallback if compaction lags)
                }
            ]
        }],
    });

    console.log("✅ Topic 'driver-updates' created with Compaction & 2 Partitions");
    await admin.disconnect();
}

initKafka().catch(console.error);