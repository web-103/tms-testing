// Imports
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import i18n from "i18n";
import path from "path";
import nodemailer from "nodemailer";
import http from "http";
import fileUpload from "express-fileupload";

import apiRouter from "./routes";
import redisClient from "./utils/redis";
import { initSocket } from "./services/socketHandler";
import { jobQueue } from "./utils/jobQueue";
import "./utils/worker";
import { Job } from "bull";
import { SOCKET_NAMESPACE } from "./utils/constant";
import models from "./models/index";

const app = express();
app.use(cors());

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "temp",
    limits: {
      fileSize: 5 * 1024 * 1024,
    },
    preserveExtension: true,
  })
);
app.use(express.static(__dirname + "/temp"));

app.use(
  "/uploads/test-cases",
  express.static(path.join(__dirname, "uploads/test-cases"))
);

app.use(
  bodyParser.json({
    limit: "2.7mb",
  })
);

app.use(
  bodyParser.urlencoded({
    limit: "2.7mb",
    extended: false,
  })
);

const server = http.createServer(app);

const io = require("socket.io")(server, {
  pingInterval: 3000,
  pingTimeout: 20000,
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
const ioNs = process.env.SOCKET_URL ? io.of(SOCKET_NAMESPACE) : io;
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

const dotenv = require("dotenv");

dotenv.config();

i18n.configure({
  locales: ["en", "ja"],
  directory: path.join(__dirname, "locales"),
  register: global,
});
app.use(i18n.init);

app.set("views", path.join(__dirname, "views"));

app.set("view engine", "ejs");

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

(global as any).transporter = transporter;

app.use("/api/v1/", apiRouter);

app.get(
  "/healthCheck",
  (req: express.Request, res: express.Response, next: express.NextFunction) => {
    res.status(200).end("OK");
  }
);

app.set("port", process.env.PORT || 5005);

server.listen(app.get("port"), () => {
  console.log(
    `${process.env.PROJECT_NAME} Application is running on port ${app.get(
      "port"
    )}...`
  );
});
