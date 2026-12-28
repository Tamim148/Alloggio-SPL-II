// Runs the API with sample data and no setup. Everything is forgotten when it stops.
import { MongoMemoryServer } from "mongodb-memory-server";

const mongo = await MongoMemoryServer.create();
process.env.MONGO_URI = mongo.getUri("alloggio");
process.env.SMTP_HOST = ""; // the sample people have made-up addresses
await import("../index.js");

// Without a model in .env the advisor still opens, with fixed answers.
if (!process.env.ADVISOR_MODEL) {
  const { setClient } = await import("../services/advisor.js");
  setClient((await import("./pretend-claude.js")).pretendClaude());
}

const { addSampleData } = await import("./sample-data.js");
const PASSWORD = "alloggio-demo";
await addSampleData(PASSWORD);
console.log(`Demo data is ready. Sign in as "traveler", "host" or "admin" with the password "${PASSWORD}".`);

for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, async () => {
    await mongo.stop();
    process.exit();
  });
