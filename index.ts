import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { lab5 } from "./lab5.ts";
import { lab6 } from "./lab6.ts";
import { coursesApi } from "./courses.ts";
import { usersApi } from "./users.ts";
import { connectDatabase } from "./database.ts";

const app = express();
app.use(cors());
app.use(express.json());
app.get("/", (_req, res) => res.send("Kambaz Web Development Server"));
app.use("/lab5", lab5);
app.use("/lab6", lab6);
app.use("/api", coursesApi, usersApi);

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.code === 11000) {
    res.status(409).json({ error: "A record with those details already exists" });
    return;
  }
  if (error.name === "ValidationError" || error.name === "CastError" || error.status === 400) {
    res.status(400).json({ error: "Invalid request data" });
    return;
  }
  console.error("Request failed:", error.name);
  res.status(500).json({ error: "Database operation failed" });
};
app.use(handleError);

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log("Kambaz server listening on port " + port));

async function initializeDatabase() {
  try {
    await connectDatabase();
  } catch (error) {
    console.error("MongoDB initialization failed:", error instanceof Error ? error.name : "Unknown error");
    setTimeout(initializeDatabase, 10000);
  }
}
void initializeDatabase();
