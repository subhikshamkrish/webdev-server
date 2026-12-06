import type { Request, Response, NextFunction, Router } from "express";
import type { Model } from "mongoose";
import { databaseReady } from "./database.ts";

export function requireDatabase(_req: Request, res: Response, next: NextFunction) {
  if (!databaseReady()) return res.status(503).json({ error: "MongoDB is unavailable" });
  next();
}

export function fields(body: Record<string, unknown> = {}, omit: string[] = []) {
  return Object.fromEntries(Object.entries(body ?? {}).filter(([key]) =>
    !["_id", ...omit].includes(key) && !key.startsWith("$") && !key.includes("."),
  ));
}

export function respondWithRecord(res: Response, record: unknown) {
  if (!record) return res.status(404).json({ error: "Record not found" });
  return res.json(record);
}

type RecordFilter = Record<string, unknown>;

export function registerCrud(
  router: Router,
  model: Model<Record<string, unknown>>,
  listPath: string,
  detailPaths: string[],
  listFilter: (req: Request) => RecordFilter = () => ({}),
  afterDelete?: (id: string) => Promise<unknown>,
) {
  const detailFilter = (req: Request) => ({
    _id: req.params.id,
    ...(req.params.courseId ? { course: req.params.courseId } : {}),
  });
  router.get(listPath, async (req, res) => res.json(await model.find(listFilter(req))));
  router.post(listPath, async (req, res) => {
    const record = await model.create({
      ...fields(req.body),
      ...(req.params.courseId ? { course: req.params.courseId } : {}),
    });
    res.status(201).json(record);
  });
  router.get(detailPaths, async (req, res) => {
    respondWithRecord(res, await model.findOne(detailFilter(req)));
  });
  router.put(detailPaths, async (req, res) => {
    const record = await model.findOneAndUpdate(detailFilter(req), {
      $set: fields(req.body, ["course"]),
    }, { returnDocument: "after", runValidators: true });
    respondWithRecord(res, record);
  });
  router.delete(detailPaths, async (req, res) => {
    const record = await model.findOneAndDelete(detailFilter(req));
    if (afterDelete && typeof req.params.id === "string") await afterDelete(req.params.id);
    respondWithRecord(res, record);
  });
}
