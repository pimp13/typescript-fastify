import { FastifyPluginAsync } from "fastify";
import { listArticles } from "./articles.service.js";
import { requireLogin } from "../../hooks/requireLogin.js";
import { getAuthUserById } from "../auth/auth.service.js";

const articlesRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', requireLogin);

  app.get('/all', async (request, reply) => {
    const user = await getAuthUserById(request.user.sub);

    if (!user) {
      return reply.code(401).send({
        ok: false,
        message: 'Unauthorized',
      });
    }

    if (!user.isActive) {
      return reply.code(403).send({
        ok: false,
        message: 'Forbidden: your account is not active',
      });
    }


    const articles = await listArticles();
    return {
      ok: true,
      message: 'Hello articles/all is called',
      data: { articles, user },
    }
  });
};

export default articlesRoutes;