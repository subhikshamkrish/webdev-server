import { Router } from "express";
import { Assignment, Course, CourseModule, Enrollment, User } from "./database.ts";
import { registerCrud, requireDatabase } from "./records.ts";

export const coursesApi = Router();
coursesApi.use(requireDatabase);

registerCrud(coursesApi, Course, "/courses", ["/courses/:id"], undefined,
  (course) => Promise.all([
    Enrollment.deleteMany({ course }),
    CourseModule.deleteMany({ course }),
    Assignment.deleteMany({ course }),
  ]),
);

registerCrud(coursesApi, CourseModule, "/courses/:courseId/modules",
  ["/modules/:id", "/courses/:courseId/modules/:id"],
  (req) => ({ course: req.params.courseId }),
);
registerCrud(coursesApi, Assignment, "/courses/:courseId/assignments",
  ["/assignments/:id", "/courses/:courseId/assignments/:id"],
  (req) => ({ course: req.params.courseId }),
);

coursesApi.get("/courses/:courseId/users", async (req, res) => {
  const ids = await Enrollment.distinct("user", { course: req.params.courseId });
  res.json(await User.find({ _id: { $in: ids } }));
});
coursesApi.get("/enrollments", async (_req, res) => res.json(await Enrollment.find()));
coursesApi.get("/users/:userId/courses", async (req, res) => {
  const ids = await Enrollment.distinct("course", { user: req.params.userId });
  res.json(await Course.find({ _id: { $in: ids } }));
});

const enrollmentPaths = ["/users/:user/courses/:course", "/courses/:course/users/:user"];
coursesApi.post(enrollmentPaths, async (req, res) => {
  const { user, course } = req.params;
  const [userExists, courseExists] = await Promise.all([User.exists({ _id: user }), Course.exists({ _id: course })]);
  if (!userExists || !courseExists) return res.status(404).json({ error: "User or course not found" });
  const enrollment = await Enrollment.findOneAndUpdate({ user, course }, {
    $setOnInsert: { user, course },
  }, { upsert: true, returnDocument: "after" });
  res.json(enrollment);
});
coursesApi.delete(enrollmentPaths, async (req, res) => {
  const { user, course } = req.params;
  res.json(await Enrollment.deleteOne({ user, course }));
});
