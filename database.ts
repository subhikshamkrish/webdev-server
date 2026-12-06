import mongoose, { Schema } from "mongoose";
import { randomUUID, scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import courses from "./database/courses.json" with { type: "json" };
import modules from "./database/modules.json" with { type: "json" };
import users from "./database/users.json" with { type: "json" };
import enrollments from "./database/enrollments.json" with { type: "json" };
import assignments from "./database/assignments.json" with { type: "json" };

function collection(name: string, fields: Record<string, unknown>, unique?: Record<string, 1>) {
  const schema = new Schema<Record<string, unknown>>({
    _id: { type: String, default: () => randomUUID() },
    ...fields,
  }, { collection: name, versionKey: false, bufferCommands: false });
  if (unique) schema.index(unique, { unique: true });
  return mongoose.model<Record<string, unknown>>(name, schema);
}

const requiredText = { type: String, required: true, trim: true };
export const Course = collection("courses", {
  name: requiredText, number: String, startDate: String, endDate: String,
  department: String, credits: Number, description: String, term: String,
  image: { type: String, default: "/images/reactjs.jpg" },
});
export const CourseModule = collection("modules", {
  name: requiredText, description: String, course: { ...requiredText, index: true },
  lessons: [Schema.Types.Mixed],
});
export const Assignment = collection("assignments", {
  title: requiredText, description: String, course: { ...requiredText, index: true },
  points: Number, available: String, due: String, until: String,
  availableDate: String, dueDate: String, untilDate: String,
});
export const User = collection("users", {
  username: requiredText, passwordHash: { type: String, select: false },
  firstName: String, lastName: String, email: String, loginId: String,
  section: String, lastActivity: String, totalActivity: String, dob: String,
  role: { type: String, default: "STUDENT" },
}, { username: 1 });
export const Enrollment = collection("enrollments", {
  user: { ...requiredText, index: true }, course: { ...requiredText, index: true },
}, { user: 1, course: 1 });
export const Todo = collection("todos", {
  title: requiredText, completed: { type: Boolean, default: false },
});
const Seed = collection("seedVersions", {});

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}

export function checkPassword(password: string, hash: string) {
  const [salt, key] = hash.split(":");
  const expected = Buffer.from(key, "hex");
  return timingSafeEqual(expected, scryptSync(password, salt, expected.length));
}

export const databaseConfigured = Boolean(process.env.DATABASE_CONNECTION_STRING);
let initialized = false;
export const databaseReady = () => initialized && mongoose.connection.readyState === 1;

export async function connectDatabase() {
  const uri = process.env.DATABASE_CONNECTION_STRING;
  if (!uri) return;

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const datasets = [
    { model: Course, records: courses },
    { model: CourseModule, records: modules },
    { model: User, records: users.map(({ password, ...user }) => ({
      ...user, passwordHash: hashPassword(password),
    })) },
    { model: Enrollment, records: enrollments },
    { model: Assignment, records: assignments },
  ];
  await Promise.all([...datasets.map(({ model }) => model.init()), Todo.init(), Seed.init()]);
  if (!await Seed.exists({ _id: "chapter6" })) {
    for (const { model, records } of datasets) {
      for (const { _id, ...record } of records) {
        await model.updateOne({ _id }, { $setOnInsert: record }, { upsert: true });
      }
    }
    await Seed.updateOne({ _id: "chapter6" }, { $setOnInsert: { _id: "chapter6" } }, { upsert: true });
  }
  initialized = true;
}
