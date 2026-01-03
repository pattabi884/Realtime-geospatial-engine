import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "swarm-simulator",
  brokers: ["127.0.0.1:9092"],
});

const producer = kafka.producer();

// 5 Drivers starting around Bangalore City Center
const DRIVERS = [
    { id: 'driver-A', lat: 12.9716, long: 77.5946, dLat: 0.0001, dLong: 0.0001 },  // NE
    { id: 'driver-B', lat: 12.9716, long: 77.5946, dLat: -0.0001, dLong: 0.0001 }, // SE
    { id: 'driver-C', lat: 12.9716, long: 77.5946, dLat: 0.0001, dLong: -0.0001 }, // NW
    { id: 'driver-D', lat: 12.9716, long: 77.5946, dLat: -0.0001, dLong: -0.0001 }, // SW
    { id: 'driver-E', lat: 12.9716, long: 77.5946, dLat: 0.0002, dLong: 0 },      // N (Fast)
];

const run = async () => {
    await producer.connect();
    console.log("🚖 SWARM SIMULATOR: Connected. Launching 5 taxis...");

    // Infinite loop to keep them moving
    while (true) {
        for (const driver of DRIVERS) {
            // 1. Move the driver
            driver.lat += driver.dLat;
            driver.long += driver.dLong;

            // 2. Send to Kafka
            await producer.send({
                topic: "driver-updates",
                messages: [{
                    key: driver.id,
                    value: JSON.stringify({ 
                        driverId: driver.id, 
                        lat: driver.lat, 
                        long: driver.long, 
                        timestamp: Date.now() 
                    })
                }],
            });
        }

        console.log(`📡 Updates sent for ${DRIVERS.length} drivers.`);
        
        // Wait 1 second before next update (Real-time speed)
        await new Promise(r => setTimeout(r, 1000));
    }
};

run().catch(console.error);