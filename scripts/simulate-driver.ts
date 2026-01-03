import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "simulator",
  brokers: ["127.0.0.1:9092"],
});

const producer = kafka.producer();

const run = async () => {
    await producer.connect();
    console.log("🚗 Simulator Connected. Flooding traffic...");

    const driverId = "driver-123";
    let lat = 12.9716; 
    let long = 77.5946;

    // Send 20 updates rapidly
    for (let i = 0; i < 20; i++) {
        lat += 0.0001; // Move slightly
        await producer.send({
            topic: "driver-updates",
            messages: [{
                key: driverId,
                value: JSON.stringify({ driverId, lat, long, timestamp: Date.now() })
            }],
        });
        console.log(`Moved ${i+1}/20`);
        await new Promise(r => setTimeout(r, 100)); // 100ms delay
    }

    await producer.disconnect();
};

run().catch(console.error);