import { FastifyPluginAsync } from "fastify";
import {
  createArticle,
  listArticles,
  updateArticleStatus,
} from "./articles.service.js";
import { requireLogin } from "../../hooks/requireLogin.js";
import { getAuthUserById } from "../auth/auth.service.js";
import { request } from "http";
import {
  articleParamsSchema,
  createArticleBodySchema,
  CreateArticleSchema,
  updateArticleStatusBodySchema,
  UpdateArticleStatusSchema,
} from "./articles.schema.js";

const articlesRoutes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", requireLogin);

  app.get("/all", async (request, reply) => {
    const user = await getAuthUserById(request.user.sub);

    if (!user) {
      return reply.code(401).send({
        ok: false,
        message: "Unauthorized",
      });
    }

    if (!user.isActive) {
      return reply.code(403).send({
        ok: false,
        message: "Forbidden: your account is not active",
      });
    }

    const articles = await listArticles();
    return {
      ok: true,
      message: "Hello articles/all is called",
      data: { articles, user },
    };
  });

  app.post<{ Body: CreateArticleSchema }>(
    "/create",
    { schema: { body: createArticleBodySchema } },
    async (request, reply) => {
      if (!request.user.sub) {
        return reply.code(401).send({
          ok: false,
          message: "Unauthorized",
        });
      }

      const article = await createArticle(request.body, request.user.sub);
      return { ok: true, data: article };
    },
  );

  app.patch<{
    Params: { id: string };
    Body: UpdateArticleStatusSchema;
  }>(
    "/:id/status",
    {
      schema: {
        params: articleParamsSchema,
        body: updateArticleStatusBodySchema,
      },
    },
    async (request, reply) => {
      const user = await getAuthUserById(request.user.sub);
      if (!user) {
        return reply.code(401).send({
          ok: false,
          message: "Unauthorized",
        });
      }

      if (!user.isActive) {
        return reply.code(403).send({
          ok: false,
          message: "Your account is not active",
        });
      }

      console.log("--------------------");
      console.log(user.id, request.body.isActive, user.role);
      console.log("--------------------");

      const article = await updateArticleStatus(request.params.id, {
        isActive: request.body.isActive,
      });

      if (!article) {
        return reply.code(404).send({
          ok: false,
          message: "Article not found or access denied",
        });
      }

      return {
        ok: true,
        message: "Article status updated successfully",
        data: article,
      };
    },
  );
};

export default articlesRoutes;
