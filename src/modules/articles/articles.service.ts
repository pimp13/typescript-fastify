import { prisma } from "../../lib/prisma.js";
import {
  CreateArticleSchema,
  UpdateArticleStatusSchema,
} from "./articles.schema.js";

export async function listArticles() {
  return prisma.article.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function createArticle(
  bodyData: CreateArticleSchema,
  userId: string,
) {
  return prisma.article.create({
    data: {
      title: bodyData.title,
      content: bodyData.content,
      userId: bodyData.userId ?? userId,
      publishedAt: bodyData.publishedAt ?? new Date(),
    },
  });
}

export async function updateArticleStatus(
  articleId: string,
  bodyData: UpdateArticleStatusSchema,
) {
  return prisma.article.update({
    where: { id: articleId },
    data: {
      isActive: bodyData.isActive,
    },
  });
}

/*

export async function updateArticleStatus(
  articleId: string,
  userId: string,
  isActive: boolean,
  isAdmin: boolean
) {
  const result = await prisma.article.updateMany({
    where: {
      id: articleId,
      ...(isAdmin ? {} : { userId }),
    },
    data: {
      isActive,
    },
  });

  if (result.count === 0) {
    return null;
  }

  return prisma.article.findUnique({
    where: {
      id: articleId,
    },
  });
}

*/
