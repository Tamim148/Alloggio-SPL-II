// Runs the API with sample data and no setup. Everything is forgotten when it stops.
import { MongoMemoryServer } from "mongodb-memory-server";

const mongo = await MongoMemoryServer.create();
process.env.MONGO_URI = mongo.getUri("alloggio");
await import("../index.js");

const { addSampleData } = await import("./sample-data.js");
const PASSWORD = "alloggio-demo";
await addSampleData(PASSWORD);
console.log(`Demo data is ready. Sign in as "traveler", "host" or "admin" with the password "${PASSWORD}".`);

for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    await mongo.stop();
    process.exit();
  });
