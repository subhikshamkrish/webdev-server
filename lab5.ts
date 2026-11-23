import { Router, type Response } from "express";

export const lab5 = Router();
lab5.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
lab5.get("/welcome", (_req, res) => res.send("Welcome to Lab 5"));

const operations = {
  add: (a: number, b: number) => a + b,
  subtract: (a: number, b: number) => a - b,
  multiply: (a: number, b: number) => a * b,
  divide: (a: number, b: number) => a / b,
};

function calculate(operation: unknown, left: unknown, right: unknown, res: Response) {
  if (typeof operation !== "string" || !Object.hasOwn(operations, operation)) {
    return res.status(400).json({ error: "Unknown operation" });
  }
  const a = typeof left === "string" && left.trim() ? Number(left) : NaN;
  const b = typeof right === "string" && right.trim() ? Number(right) : NaN;
  const result = operations[operation as keyof typeof operations](a, b);
  if (![a, b, result].every(Number.isFinite)) {
    return res.status(400).json({ error: "Enter valid operands and use a nonzero divisor" });
  }
  res.send(String(result));
}

for (const operation of Object.keys(operations)) {
  lab5.get("/" + operation + "/:a/:b", (req, res) =>
    calculate(operation, req.params.a, req.params.b, res),
  );
}
lab5.get("/calculator", (req, res) =>
  calculate(req.query.operation, req.query.a, req.query.b, res),
);

const assignment = {
  id: 1,
  title: "NodeJS Assignment",
  description: "Create a NodeJS server with ExpressJS",
  due: "2021-10-10",
  completed: false,
  score: 0,
};
const moduleExample = {
  id: "1",
  name: "HTTP Servers",
  description: "Practice HTTP requests and responses",
  course: "Web Development",
};

lab5.get("/assignment", (_req, res) => res.json(assignment));
lab5.get("/assignment/title", (_req, res) => res.json(assignment.title));
lab5.get("/assignment/title/:title", (req, res) => {
  assignment.title = req.params.title;
  res.json(assignment);
});
lab5.get("/assignment/score/:score", (req, res) => {
  const score = Number(req.params.score);
  if (!Number.isFinite(score)) return res.status(400).json({ error: "Invalid score" });
  assignment.score = score;
  res.json(assignment);
});
lab5.get("/assignment/completed/:completed", (req, res) => {
  assignment.completed = req.params.completed === "true";
  res.json(assignment);
});
lab5.get("/module", (_req, res) => res.json(moduleExample));
lab5.get("/module/name", (_req, res) => res.json(moduleExample.name));
lab5.get("/module/name/:name", (req, res) => {
  moduleExample.name = req.params.name;
  res.json(moduleExample);
});
lab5.get("/module/description/:description", (req, res) => {
  moduleExample.description = req.params.description;
  res.json(moduleExample);
});

type Todo = { id: number; title: string; completed: boolean; description?: string };
const todos: Todo[] = [false, true, false, true].map((completed, index) => ({
  id: index + 1,
  title: "Task " + (index + 1),
  completed,
}));
let nextId = todos.length + 1;
const findTodo = (id: string) => todos.find((todo) => todo.id === Number(id));

function deleteTodo(id: string, res: Response, legacy = false) {
  const index = todos.findIndex((todo) => todo.id === Number(id));
  if (index === -1) return res.status(404).json({ error: "Todo not found" });
  todos.splice(index, 1);
  if (legacy) return res.json(todos);
  res.sendStatus(204);
}

function todoFields(body: Partial<Todo> | undefined) {
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title) return null;
  return {
    title,
    completed: body?.completed === true,
    description: typeof body?.description === "string" ? body.description : "",
  };
}

lab5.get("/todos", (req, res) => {
  const { completed } = req.query;
  res.json(completed === undefined ? todos : todos.filter((todo) =>
    String(todo.completed) === completed,
  ));
});
lab5.get("/todos/create", (_req, res) => {
  todos.push({ id: nextId++, title: "New Task", completed: false });
  res.json(todos);
});
lab5.get("/todos/:id/delete", (req, res) => deleteTodo(req.params.id, res, true));
lab5.get("/todos/:id", (req, res) => {
  const todo = findTodo(req.params.id);
  return todo ? res.json(todo) : res.status(404).json({ error: "Todo not found" });
});
for (const property of ["title", "completed", "description"] as const) {
  lab5.get<{ id: string; value: string }>("/todos/:id/" + property + "/:value", (req, res) => {
    const todo = findTodo(req.params.id);
    if (!todo) return res.status(404).json({ error: "Todo not found" });
    if (property === "completed") todo.completed = req.params.value === "true";
    else todo[property] = req.params.value;
    res.json(todos);
  });
}
lab5.post("/todos", (req, res) => {
  const fields = todoFields(req.body);
  if (!fields) return res.status(400).json({ error: "Todo title is required" });
  const todo = { id: nextId++, ...fields };
  todos.push(todo);
  res.status(201).json(todo);
});
lab5.delete("/todos/:id", (req, res) => deleteTodo(req.params.id, res));
lab5.put("/todos/:id", (req, res) => {
  const todo = findTodo(req.params.id);
  if (!todo) return res.status(404).json({ error: "Todo not found" });
  const fields = todoFields({ ...todo, ...req.body });
  if (!fields) return res.status(400).json({ error: "Todo title is required" });
  res.json(Object.assign(todo, fields));
});
