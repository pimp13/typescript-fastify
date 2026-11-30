export type CreateArticleSchema = {
  title: string;
  content: string;
  publishedAt: string;
  isActive: string;
  userId: string;
}

export const createArticleBodySchema = {
  type: 'object',
  required: ['title', 'content', 'isActive'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 3 },
    content: { type: 'string' },
    publishedAt: { type: 'string' },
    isActive: { type: 'boolean' },
    userId: { type: 'string' },
  },
} as const;
