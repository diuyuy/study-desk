import { Env } from "@/types/server";
import { Hono } from "hono";

const wordRoute = new Hono<Env>();

export default wordRoute;
