import { prisma } from "../../lib/prisma.js";
import { CreateArticleSchema } from "./articles.schema.js";

export async function listArticles() {
  return prisma.article.findMany({
    orderBy: { createdAt: 'desc' },
  });
}


export async function createArticle(bodyData: CreateArticleSchema, userId: string) {
  return prisma.article.create({
    data: {
      title: bodyData.title,
      content: bodyData.content,
      userId: bodyData.userId ?? userId,
      publishedAt: bodyData.publishedAt ?? new Date(),
    }
  });
}