import { Router, type Request, type Response } from "express";
import { checkPassword, Enrollment, hashPassword, User } from "./database.ts";
import { fields, respondWithRecord } from "./records.ts";

export const usersApi = Router();

function userFields(body: Record<string, unknown> = {}) {
  const data = fields(body, ["password", "passwordHash"]);
  if (typeof body.password === "string" && body.password) {
    data.passwordHash = hashPassword(body.password);
  }
  return data;
}

async function createUser(req: Request, res: Response) {
  const { passwordHash, ...profile } = (await User.create(userFields(req.body))).toObject();
  res.status(201).json(profile);
}

usersApi.get("/users", async (req, res) => {
  const { role, name } = req.query;
  const filter: Record<string, unknown> = {};
  if (typeof role === "string" && role) filter.role = role;
  if (typeof name === "string" && name.trim()) {
    const literal = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(literal, "i");
    filter.$or = [{ firstName: regex }, { lastName: regex }];
  }
  res.json(await User.find(filter));
});
usersApi.post("/users", createUser);
usersApi.post("/users/signup", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }
  req.body.role = "STUDENT";
  await createUser(req, res);
});
usersApi.post("/users/signin", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(401).json({ error: "Invalid username or password" });
  }
  const user = await User.findOne({ username: username.trim() }).select("+passwordHash");
  const hash = user?.get("passwordHash");
  if (!user || typeof hash !== "string" || !checkPassword(password, hash)) {
    return res.status(401).json({ error: "Invalid username or password" });
  }
  const { passwordHash, ...profile } = user.toObject();
  res.json(profile);
});
usersApi.get("/users/:id", async (req, res) => {
  respondWithRecord(res, await User.findById(req.params.id));
});
usersApi.put("/users/:id", async (req, res) => {
  respondWithRecord(res, await User.findByIdAndUpdate(req.params.id, {
    $set: userFields(req.body),
  }, { returnDocument: "after", runValidators: true }));
});
usersApi.delete("/users/:id", async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  await Enrollment.deleteMany({ user: req.params.id });
  respondWithRecord(res, user);
});
