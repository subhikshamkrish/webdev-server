import { Router } from "express";
import courses from "./database/courses.json" with { type: "json" };
import modules from "./database/modules.json" with { type: "json" };

export const coursesApi = Router();
coursesApi.get("/courses", (_req, res) => res.json(courses));
coursesApi.get("/courses/:courseId/modules", (req, res) => {
  res.json(modules.filter((module) => module.course === req.params.courseId));
});
