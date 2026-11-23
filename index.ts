import express from "express";
import cors from "cors";
import { lab5 } from "./lab5.ts";
import { coursesApi } from "./courses.ts";

const app = express();
app.use(cors());
app.use(express.json());
app.get("/", (_req, res) => res.send("Kambaz Web Development Server"));
app.use("/lab5", lab5);
app.use("/api", coursesApi);
app.listen(Number(process.env.PORT ?? 4000), () => {
  console.log("Kambaz server listening on port " + (process.env.PORT ?? 4000));
});
