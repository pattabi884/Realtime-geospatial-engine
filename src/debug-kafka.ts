import { kafka } from "./config/kafka";

async function debugCluster() {
    const admin = kafka.admin();
    console.log("🕵️ Starting Kafka Diagnostics...");

    try {
        await admin.connect();
        console.log("✅ Admin Connection: Success");

        // 1. Check Cluster Info
        const cluster = await admin.describeCluster();
        console.log(`\n📊 Cluster Info:`);
        console.log(`   - Brokers: ${cluster.brokers.map(b => `${b.nodeId} (${b.host}:${b.port})`).join(", ")}`);
        console.log(`   - Controller ID: ${cluster.controller}`);

        // 2. Check Topics
        const topics = await admin.listTopics();
        console.log(`\n📂 Topics Found (${topics.length}):`);
        console.log(`   - ${topics.join("\n   - ")}`);

        // 3. Deep Dive into Internal Topics
        // Consumers CRASH if "__consumer_offsets" is missing or under-replicated.
        if (!topics.includes("__consumer_offsets")) {
            console.error("\n❌ CRITICAL ERROR: '__consumer_offsets' topic is MISSING.");
            console.error("   This is why your consumer crashes. Kafka failed to auto-create it.");
        } else {
            const metadata = await admin.fetchTopicMetadata({ topics: ["__consumer_offsets"] });
            const partitions = metadata.topics[0].partitions;
            console.log(`\n⚙️ Internal Topic '__consumer_offsets' Status:`);
            partitions.forEach(p => {
                const isr = p.isr.length;
                const replicas = p.replicas.length;
                console.log(`   - Partition ${p.partitionId}: Replicas=${replicas}, ISR=${isr} ${isr < replicas ? "⚠️ (Under Replicated)" : "✅"}`);
            });
        }

        await admin.disconnect();

    } catch (e: any) {
        console.error("\n❌ DIAGNOSTIC FAILED:", e.message);
    }
}

debugCluster();