import { Kafka, logLevel, RetryOptions } from "kafkajs";
import dotenv from "dotenv";

dotenv.config();

export const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || "uber-backend",
  brokers: [process.env.KAFKA_BROKER || "127.0.0.1:9092"],
  logLevel: logLevel.INFO,
  retry: {
    initialRetryTime: 300,
    retries: 10, // Try 10 times before giving up
  }
});