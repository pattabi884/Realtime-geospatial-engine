# 🚖 Real-Time Ride Sharing Engine (Uber Backend Clone)

A high-throughput, distributed system backend capable of handling real-time geospatial data at scale. Built with **Node.js, Kafka, Redis, PostGIS, and React**.

## 🏗️ Architecture

The system is designed to handle the "High Frequency Write" problem common in mobility apps.

`[Simulator] -> [Kafka] -> [Node.js Consumer] -> [Strategies]`

**The Consumer implements 3 parallel strategies:**
1.  **Real-Time Push:** WebSockets (Socket.io) broadcast updates to the frontend immediately.
2.  **State Management:** Redis (GeoHash) maintains a live snapshot of active drivers with TTL-based "Liveness" checks.
3.  **Persistence:** PostGIS stores historical paths using a batched-write strategy to optimize IOPS.

## 🚀 Tech Stack

* **Core:** Node.js, TypeScript
* **Messaging:** Apache Kafka (Confluent)
* **State/Cache:** Redis (Geospatial & TTL)
* **Database:** PostgreSQL + PostGIS (Geometry Type)
* **Frontend:** React, Leaflet, Vite
* **Infra:** Docker & Docker Compose

## 🛠️ Prerequisites

* Docker Desktop (Running)
* Node.js (v18+)

## ⚡ Quick Start

1. Start Infrastructure
Spin up Kafka, Zookeeper, Redis, and Postgres containers.
```bash
docker-compose up -d
2. Start Backend Server
This connects to the containers, runs migrations, and starts the Kafka Consumer.

Bash

npm run dev
API: http://localhost:3000

Socket: ws://localhost:3000

3. Start Frontend Dashboard
Launch the React visualization layer.

Bash

cd frontend
npm run dev
Dashboard: http://localhost:5173

4. Ignite the Simulator
Simulate a fleet of 5 taxis driving through Bangalore.

Bash

# Open a new terminal
npx ts-node scripts/simulate-swarm.ts
🧠 Key Engineering Features implemented
1. Geo-Spatial Sharding (Kafka)
We use the driverId as the Partition Key. This ensures that all updates for a specific driver land in the same partition, guaranteeing sequential processing order (Location A -> Location B).

2. Backpressure & Load Shedding
The consumer calculates Lag (Current Time - Event Timestamp). If the system falls behind by >2 seconds, it drops stale location frames to prioritize live data.

3. The "Ghost Driver" Fix (Redis TTL)
We solve the stale data problem by pairing GEOADD with a SET EX (TTL) key. Drivers must heartbeat every 10 seconds or they are automatically removed from the "Nearby" search index.

4. Write Batching (Postgres)
Instead of executing an INSERT for every location ping, we buffer updates in memory and flush them to PostGIS in batches of 100 (or every 5 seconds). This reduces Database IOPS by ~99%.

📸 Demo
Open the Frontend.

Run the Simulator.

Watch 5 distinct drivers move in real-time.

Kill the simulator -> Watch drivers disappear after 15s (TTL expiry).