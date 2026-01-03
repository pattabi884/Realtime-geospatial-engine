import { AppDataSource } from "../config/data-source";
import { LocationHistory } from "../entities/LocationHistory";

export class DatabaseService {
    private buffer: Partial<LocationHistory>[] = [];
    private readonly BATCH_SIZE = 100;
    private readonly FLUSH_INTERVAL_MS = 5000; // 5 Seconds

    constructor() {
        // Auto-flush every 5 seconds (Time-based trigger)
        setInterval(() => this.flush(), this.FLUSH_INTERVAL_MS);
    }

    async addLocation(driverId: string, lat: number, long: number) {
        this.buffer.push({
            driverId,
            latitude: lat,
            longitude: long,
            // FIX: Use Standard GeoJSON Format
            location: {
                type: "Point",
                coordinates: [long, lat] // Note: GeoJSON uses [Longitude, Latitude]
            }
        });

        if (this.buffer.length >= this.BATCH_SIZE) {
            await this.flush();
        }
    }

    private async flush() {
        if (this.buffer.length === 0) return;

        const dataToWrite = [...this.buffer]; // Copy buffer
        this.buffer = []; // Clear buffer immediately

        try {
            // Bulk Insert: Generates a single SQL query:
            // INSERT INTO location_history VALUES (...), (...), (...)
            await AppDataSource.getRepository(LocationHistory)
                .createQueryBuilder()
                .insert()
                .values(dataToWrite)
                .execute();

            console.log(`💾 [Batch Write] Persisted ${dataToWrite.length} records to Postgres`);
        } catch (err) {
            console.error("❌ Batch Write Failed:", err);
            // In a real app, you might retry or dump to a "Dead Letter Queue" file
        }
    }
}

export const databaseService = new DatabaseService();