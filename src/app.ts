import { join } from "node:path";
import Fastify, { FastifyReply, FastifyRequest } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import healthRoutes from "./routes/health.js";
import usersRoutes from "./modules/users/users.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import ssoRoutes from "./modules/sso/sso.routes.js";
import monitoringRoutes from "./modules/monitoring/monitoring.routes.js";
import chanRoutes from "./modules/chan/chan.routes.js";
import chanAdminRoutes from "./modules/chan/chan.admin.routes.js";
import bmsRoutes from "./modules/bms/bms.routes.js";
import bmsAdminRoutes from "./modules/bms/bms.admin.routes.js";
import requestMetricsPlugin from "./plugins/request-metrics.js";
import articlesRoutes from "./modules/articles/articles.routes.js";
import { env } from "./config/env.js";

export function buildApp() {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport:
        env.NODE_ENV === "development"
          ? { target: "pino-pretty", options: { colorize: true } }
          : undefined,
    },
  });

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET environment variable is required");
  }

  const corsOrigin = process.env.CORS_ORIGIN ?? "http://localhost:3001";
  const allowedOrigins = corsOrigin.split(",").map((origin) => origin.trim());
  app.register(cors, {
    origin: (origin, callback) => {
      // Allow requests without Origin (e.g. server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Not allowed by CORS"), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept", "Origin"],
    maxAge: 86400,
  });

  app.register(cookie);
  app.register(jwt, {
    secret: jwtSecret,
    cookie: {
      cookieName: "__token_auth__",
      signed: false,
    },
  });
  app.register(multipart, {
    limits: {
      fileSize: 20 * 1024 * 1024,
      files: 1,
    },
  });
  app.register(fastifyStatic, {
    root: join(process.cwd(), "uploads"),
    prefix: "/uploads/",
    decorateReply: false,
  });

  app.register(requestMetricsPlugin);

  app.register(healthRoutes, { prefix: "/api" });
  app.register(authRoutes, { prefix: "/api/auth" });
  app.register(ssoRoutes, { prefix: "/api/sso" });
  app.register(usersRoutes, { prefix: "/api/users" });
  app.register(monitoringRoutes, { prefix: "/api/monitoring" });
  app.register(chanRoutes, { prefix: "/api/chan" });
  app.register(chanAdminRoutes, { prefix: "/api/admin/chan" });
  app.register(bmsRoutes, { prefix: "/api/bms" });
  app.register(bmsAdminRoutes, { prefix: "/api/admin/bms" });
  app.register(articlesRoutes, { prefix: "/api/articles" });

  app.setNotFoundHandler((request, reply) => {
    return reply.code(404).send({
      ok: false,
      message: `Route ${request.method} ${request.url} not found`,
    });
  });

  app.setErrorHandler(
    (error: any, request: FastifyRequest, reply: FastifyReply) => {
      request.log.error(error);

      return reply.code(error.statusCode ?? 500).send({
        ok: false,
        message: error.statusCode ? error.message : "Internal Server Error",
      });
    },
  );

  return app;
}
