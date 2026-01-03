import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

// We create a dedicated Redis connection for this service
const redis = new Redis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: 6379
});

export class LocationService {
    
    // One big key for the geospatial index
    private readonly GEO_KEY = "driver-locations";

    async updateLocation(driverId: string, lat: number, long: number) {
        // Pipeline: Send multiple commands in one network packet (Optimization)
        const pipeline = redis.pipeline();

        // 1. Update the Map (Persists driver in the Geo Index)
        pipeline.geoadd(this.GEO_KEY, long, lat, driverId);

        // 2. Reset the "Freshness Timer" (Expires in 10 seconds)
        // If this key dies, the driver is considered "Offline"
        pipeline.set(`driver:${driverId}:active`, "1", "EX", 10);

        await pipeline.exec();
    }

    async getNearbyDrivers(lat: number, long: number, radiusKm: number) {
        // 1. Ask Redis: "Who is near [lat, long]?"
        // Returns: [ ['driver-123', '0.5'], ['driver-456', '3.2'] ]
        const rawDrivers = await redis.georadius(
            this.GEO_KEY,
            long,
            lat,
            radiusKm,
            "km",
            "WITHDIST"
        ) as [string, string][];

        if (rawDrivers.length === 0) return [];

        // 2. The Freshness Check (CRITICAL STEP)
        // We get the IDs of all found drivers
        const driverIds = rawDrivers.map(d => d[0]);

        // We check if their "active" keys still exist
        // MGET is fast: it checks all keys in one go
        const activeFlags = await redis.mget(driverIds.map(id => `driver:${id}:active`));

        // 3. Filter: Only keep drivers who are active
        const activeDrivers = rawDrivers.filter((_, index) => {
            return activeFlags[index] !== null; // If null, the key expired -> Driver is offline
        });

        return activeDrivers.map(d => ({
            id: d[0],
            distanceKm: d[1]
        }));
    }
}

export const locationService = new LocationService();