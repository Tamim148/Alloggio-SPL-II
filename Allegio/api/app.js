import fs from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import multer from "multer";
import { loadUser } from "./middlewares/auth.js";
import { UPLOAD_DIR } from "./middlewares/upload.js";
import adminRoute from "./routes/admin.js";
import advisorRoute from "./routes/advisor.js";
import authRoute from "./routes/auth.js";
import bookingsRoute from "./routes/bookings.js";
import hotelsRoute from "./routes/hotels.js";
import { createError } from "./services/errors.js";

const CLIENT = path.join(import.meta.dirname, "..", "client", "dist");

const app = express();
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY));
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use("/uploads", express.static(UPLOAD_DIR, { fallthrough: false, immutable: true, maxAge: "1y" }));

app.use("/api", express.json({ limit: "50kb" }), cookieParser(), loadUser);
app.use("/api/auth", authRoute);
app.use("/api/hotels", hotelsRoute);
app.use("/api/bookings", bookingsRoute);
app.use("/api/admin", adminRoute);
app.use("/api/advisor", advisorRoute);
app.use("/api", (req, res, next) => next(createError(404, "Not found.")));

// In production this process also serves the built client.
if (fs.existsSync(CLIENT)) {
  app.use(express.static(CLIENT));
  app.get("/{*path}", (req, res) => res.sendFile(path.join(CLIENT, "index.html")));
}

const UPLOAD_ERRORS = {
  LIMIT_FILE_SIZE: "Each photo can be up to 5 MB.",
  LIMIT_FILE_COUNT: "That is too many photos at once.",
};

// Express knows error handlers by their four parameters.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let { status = 500, message } = err;
  if (err instanceof multer.MulterError) [status, message] = [400, UPLOAD_ERRORS[err.code] ?? "The upload failed."];
  else if (err.code === 11000) [status, message] = [409, "That already exists."];
  else if (err.type === "entity.parse.failed") message = "The request was not valid JSON.";
  if (status >= 500) {
    console.error(err);
    message = "Something went wrong on our side. Please try again.";
  }
  res.status(status).json({ message });
});

export default app;
