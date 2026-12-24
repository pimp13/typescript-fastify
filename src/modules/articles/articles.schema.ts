// -------- Create A New Article Schema --------
export type CreateArticleSchema = {
  title: string;
  content: string;
  publishedAt: string;
  isActive: string;
  userId: string;
};

export const createArticleBodySchema = {
  type: "object",
  required: ["title", "content", "isActive"],
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 3 },
    content: { type: "string" },
    publishedAt: { type: "string" },
    isActive: { type: "boolean" },
    userId: { type: "string" },
  },
} as const;

// -------- Change Article Status Schema --------
export type UpdateArticleStatusSchema = {
  isActive: boolean;
};

export const updateArticleStatusBodySchema = {
  type: "object",
  required: ["isActive"],
  additionalProperties: false,
  properties: {
    isActive: {
      type: "boolean",
    },
  },
} as const;

export const articleParamsSchema = {
  type: "object",
  required: ["id"],
  additionalProperties: false,
  properties: {
    id: {
      type: "string",
      minLength: 1,
    },
  },
} as const;
