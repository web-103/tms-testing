import { Sentry } from "./config/sentry";
import express from "express";
const app = express();
import cors from "cors";
import bodyParser from "body-parser";
import i18n from "i18n";
import path from "path";
import nodemailer from "nodemailer";
import http from "http";
import fileUpload from "express-fileupload";

import apiRouter from "./routes";
import { rateLimiterMiddleware } from "./middlewares/rateLimitMiddleware";
import redisClient from "./utils/redis";
import { initSocket } from "./services/socketHandler";
import { jobQueue } from "./utils/jobQueue";
import "./utils/worker";
import { Job } from "bull";
import { ENVIRONMENTS, SOCKET_NAMESPACE } from "./utils/constant";
import models from "./models/index";

app.use(cors());

app.use(
  fileUpload({
    useTempFiles: true, // Use temporary files for uploads
    tempFileDir: "temp", // Directory for temporary files
    limits: {
      fileSize: 5 * 1024 * 1024, // Set file size limit to 5MB
    },
    preserveExtension: true,
  })
);
app.use(express.static(__dirname + "/temp"));

app.use(
  "/uploads/test-cases",
  express.static(path.join(__dirname, "uploads/test-cases"))
);

// JSON parser for request bodies
app.use(
  bodyParser.json({
    limit: "2.7mb", // Set a limit for the size of JSON request bodies
  })
);

// URL-encoded parser for request bodies
app.use(
  bodyParser.urlencoded({
    limit: "2.7mb", // Set a limit for URL-encoded request bodies
    extended: false, // Disable the extended option
  })
);

const server = http.createServer(app);

const io = require("socket.io")(server, {
  pingInterval: 3000, // how often to ping/pong.
  pingTimeout: 20000, // time after which the connection is considered timed-out.
  cors: {
    origin: "*",
  },
  allowEIO3: true,
  handlePreflightRequest: (req, res) => {
    const headers = {
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": true,
    };
    res.writeHead(200, headers);
    res.end();
  },
});

app.locals.io = io;

initSocket(io);
const ioNs = io.of(SOCKET_NAMESPACE);
redisClient.on("connect", () => console.log("✅ Redis connected"));

jobQueue.on("active", async (job: Job) => {
  if (job.data.socketId) {
    const exists = await models.Users.findOne({
      where: { id: job.data.userId, deletedAt: null },
    });
    ioNs.to(exists.socketId).emit("jobActive", {
      data: {
        eventType: "jobActive",
        jobId: job.data.historyIds,
      },
    });
  }
});

jobQueue.on("completed", async (job: Job, result) => {
  if (job.data.socketId) {
    const exists = await models.Users.findOne({
      where: { id: job.data.userId, deletedAt: null },
    });
    const sId =
      job.data.socketId === exists.socketId
        ? job.data.socketId
        : exists.socketId;
    ioNs.to(sId).emit("jobCompleted", {
      data: {
        eventType: "jobCompleted",
        jobId: job.data.historyIds,
      },
    });
  }
});

jobQueue.on("failed", (job: Job, err) => {
  if (job?.data?.socketId) {
    ioNs.to(job.data.socketId).emit("jobFailed", {
      data: {
        eventType: "jobFailed",
        jobId: job.data.historyIds,
      },
    });
  }
});

const dotenv = require("dotenv"); // Import dotenv for environment variable management

// Load configuration from .env file
dotenv.config();

// Configure locales for internationalization
i18n.configure({
  locales: ["en", "ja"], // Supported locales
  directory: path.join(__dirname, "locales"), // Directory for locale files
  register: global, // Register i18n globally
});
app.use(i18n.init); // Initialize i18n middleware

// Set the views folder for email templates
app.set("views", path.join(__dirname, "views")); // Set views directory

// Set the template engine for view files (EJS)
app.set("view engine", "ejs");

// Configure SMTP settings for Nodemailer
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Make transporter available globally
(global as any).transporter = transporter;

app.use("/api/v1/", apiRouter);

// Define a health check endpoint
app.get(
  "/healthCheck",
  (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // Respond with a 200 OK status indicating the service is up and running
    res.status(200).end();
  }
);

app.get(
  "/api/v1/redistest",
  rateLimiterMiddleware(),
  async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const pong = await redisClient.ping();

    if (pong === "PONG") {
      res.status(200).json({ status: "Redis connected ✅" });
    } else {
      res.status(500).json({ status: "Redis not responding ❌" });
    }
  }
);

const isDev = process.env.ENVIRONMENT === ENVIRONMENTS.DEVELOPMENT;

if (isDev) {
  app.get("/sentry-test", (req, res) => {
    Sentry.captureMessage("TMS: Manual Sentry test message", {
      level: "error",
    });
    res.json({ message: "TMS: Manual test message sent to Sentry!" });
  });

  app.use(Sentry.expressErrorHandler());

  app.use((err, req, res, next) => {
    res.status(500).send(res.sentry + "\n");
  });
}

// Set the server port from environment variables or use default port
app.set("port", process.env.PORT || 5001);

server.listen(app.get("port"), () => {
  console.log(
    `${process.env.PROJECT_NAME} Application is running on port ${app.get(
      "port"
    )}...`
  ); // Log the server's running status
});
