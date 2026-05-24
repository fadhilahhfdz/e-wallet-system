import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors";
import { errorMiddleware } from "./middlewares/error.middleware";
import routes from "./routes";

/**
 * ------------------------------------------------------------------
 * EXPRESS APP
 * ------------------------------------------------------------------
 * Configures global middleware, routes, and error handling.
 */

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));

app.use("/api", routes);

app.use(errorMiddleware);

export default app;
