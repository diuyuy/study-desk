import { globalExceptionHandler } from "@/server/common/errors/global-exception-handler";
import { registerMiddlewares } from "@/server/common/initialize/register-middleware";
import { sessionMiddleware } from "@/server/common/middleware/session.middleware";
import folderRoute from "@/server/features/folders/folder.route";
import noteRoute from "@/server/features/notes/note.route";
import reviewRoute from "@/server/features/reviews/review.route";
import todoRoute from "@/server/features/todos/todo.route";
import wordRoute from "@/server/features/words/word.route";
import { Env } from "@/types/server";
import { handle } from "@hono/vercel";
import { Hono } from "hono";

const app = new Hono<Env>().basePath("/api");
app.onError(globalExceptionHandler);

app.get("/hello", (c) => {
  return c.json({
    message: "Hello Next.js!",
  });
});

registerMiddlewares(app);

// **Protected Routes
app.use(sessionMiddleware);
app.route("/folders", folderRoute);
app.route("/notes", noteRoute);
app.route("/reviews", reviewRoute);
app.route("/todos", todoRoute);
app.route("/words", wordRoute);

export const GET = handle(app);

export const POST = handle(app);

export const PATCH = handle(app);

export const DELETE = handle(app);
