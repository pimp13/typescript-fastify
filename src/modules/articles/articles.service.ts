import { prisma } from "../../lib/prisma.js";

export async function listArticles() {
  return prisma.article.findMany({
    orderBy: { createdAt: 'desc' },
  });
}