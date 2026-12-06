import { Router } from "express";
import { databaseConfigured, databaseReady, Todo } from "./database.ts";
import { registerCrud, requireDatabase } from "./records.ts";

export const lab6 = Router();
lab6.get("/status", (_req, res) => {
  const mongo = databaseReady();
  res.json({
    mongo,
    configured: databaseConfigured,
    note: !databaseConfigured ? "DATABASE_CONNECTION_STRING not set"
      : mongo ? "MongoDB connected" : "MongoDB unavailable",
  });
});
lab6.use(requireDatabase);
registerCrud(lab6, Todo, "/todos", ["/todos/:id"], (req) => {
  if (req.query.completed === "true") return { completed: true };
  if (req.query.completed === "false") return { completed: false };
  return {};
});
