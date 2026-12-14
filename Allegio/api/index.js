import mongoose from "mongoose";
import app from "./app.js";

const { MONGO_URI, PORT = 8800 } = process.env;
if (!MONGO_URI) {
  console.error("MONGO_URI is not set. Copy .env.example to .env, or run `npm run demo` to try the site without a database.");
  process.exit(1);
}

await mongoose.connect(MONGO_URI);
// The unique index on nights must exist before the first booking.
await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
app.listen(PORT, () => console.log(`API ready on http://localhost:${PORT}`));
