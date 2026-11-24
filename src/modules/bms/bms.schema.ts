export const createBuildingBodySchema = {
  type: 'object',
  required: ['name'],
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 2, maxLength: 120 },
    address: { type: 'string', maxLength: 300 },
    chargeFormula: {
      type: 'string',
      enum: ['EQUAL', 'BY_AREA', 'HYBRID'],
    },
    fixedFeePerUnit: { type: 'integer', minimum: 0 },
    feePerSqm: { type: 'integer', minimum: 0 },
    lateFeePercent: { type: 'integer', minimum: 0, maximum: 100 },
  },
} as const;

export type CreateBuildingBody = {
  name: string;
  address?: string;
  chargeFormula?: 'EQUAL' | 'BY_AREA' | 'HYBRID';
  fixedFeePerUnit?: number;
  feePerSqm?: number;
  lateFeePercent?: number;
};

export const updateBuildingBodySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: { type: 'string', minLength: 2, maxLength: 120 },
    address: { type: 'string', maxLength: 300 },
    chargeFormula: {
      type: 'string',
      enum: ['EQUAL', 'BY_AREA', 'HYBRID'],
    },
    fixedFeePerUnit: { type: 'integer', minimum: 0 },
    feePerSqm: { type: 'integer', minimum: 0 },
    lateFeePercent: { type: 'integer', minimum: 0, maximum: 100 },
    isActive: { type: 'boolean' },
  },
} as const;

export type UpdateBuildingBody = Partial<{
  name: string;
  address: string;
  chargeFormula: 'EQUAL' | 'BY_AREA' | 'HYBRID';
  fixedFeePerUnit: number;
  feePerSqm: number;
  lateFeePercent: number;
  isActive: boolean;
}>;

export const createUnitBodySchema = {
  type: 'object',
  required: ['number'],
  additionalProperties: false,
  properties: {
    number: { type: 'string', minLength: 1, maxLength: 40 },
    floor: { type: ['integer', 'null'] },
    areaSqm: { type: 'number', minimum: 0 },
    parkingCount: { type: 'integer', minimum: 0 },
    storageCount: { type: 'integer', minimum: 0 },
  },
} as const;

export type CreateUnitBody = {
  number: string;
  floor?: number | null;
  areaSqm?: number;
  parkingCount?: number;
  storageCount?: number;
};

export const addMemberBodySchema = {
  type: 'object',
  required: ['email', 'role'],
  additionalProperties: false,
  properties: {
    email: { type: 'string', format: 'email' },
    role: {
      type: 'string',
      enum: ['MANAGER', 'BOARD', 'RESIDENT', 'GUARD'],
    },
  },
} as const;

export type AddMemberBody = {
  email: string;
  role: 'MANAGER' | 'BOARD' | 'RESIDENT' | 'GUARD';
};

export const addOccupancyBodySchema = {
  type: 'object',
  required: ['unitId', 'email', 'type'],
  additionalProperties: false,
  properties: {
    unitId: { type: 'string', minLength: 1 },
    email: { type: 'string', format: 'email' },
    type: { type: 'string', enum: ['OWNER', 'TENANT'] },
    isPrimary: { type: 'boolean' },
  },
} as const;

export type AddOccupancyBody = {
  unitId: string;
  email: string;
  type: 'OWNER' | 'TENANT';
  isPrimary?: boolean;
};

export const createPeriodBodySchema = {
  type: 'object',
  required: ['label', 'yearMonth', 'dueDate'],
  additionalProperties: false,
  properties: {
    label: { type: 'string', minLength: 2, maxLength: 120 },
    yearMonth: { type: 'string', minLength: 4, maxLength: 20 },
    dueDate: { type: 'string', minLength: 8 },
    notes: { type: 'string', maxLength: 500 },
  },
} as const;

export type CreatePeriodBody = {
  label: string;
  yearMonth: string;
  dueDate: string;
  notes?: string;
};

export const createPaymentBodySchema = {
  type: 'object',
  required: ['unitId', 'amount', 'method'],
  additionalProperties: false,
  properties: {
    unitId: { type: 'string', minLength: 1 },
    amount: { type: 'integer', minimum: 1 },
    method: {
      type: 'string',
      enum: ['CASH', 'CARD', 'TRANSFER', 'OTHER'],
    },
    note: { type: 'string', maxLength: 500 },
    invoiceId: { type: 'string' },
  },
} as const;

export type CreatePaymentBody = {
  unitId: string;
  amount: number;
  method: 'CASH' | 'CARD' | 'TRANSFER' | 'OTHER';
  note?: string;
  invoiceId?: string;
};

export const createExpenseBodySchema = {
  type: 'object',
  required: ['title', 'amount', 'category', 'spentAt'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 2, maxLength: 160 },
    amount: { type: 'integer', minimum: 1 },
    category: { type: 'string', minLength: 1, maxLength: 80 },
    spentAt: { type: 'string', minLength: 8 },
    note: { type: 'string', maxLength: 500 },
    periodId: { type: 'string' },
  },
} as const;

export type CreateExpenseBody = {
  title: string;
  amount: number;
  category: string;
  spentAt: string;
  note?: string;
  periodId?: string;
};

export const createTicketBodySchema = {
  type: 'object',
  required: ['title', 'description'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 2, maxLength: 160 },
    description: { type: 'string', minLength: 2, maxLength: 4000 },
    unitId: { type: 'string' },
    priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
  },
} as const;

export type CreateTicketBody = {
  title: string;
  description: string;
  unitId?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
};

export const updateTicketBodySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    status: {
      type: 'string',
      enum: ['OPEN', 'IN_PROGRESS', 'DONE', 'CANCELLED'],
    },
    priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
  },
} as const;

export type UpdateTicketBody = Partial<{
  status: 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
}>;

export const createAnnouncementBodySchema = {
  type: 'object',
  required: ['title', 'body'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 2, maxLength: 160 },
    body: { type: 'string', minLength: 2, maxLength: 8000 },
    pinned: { type: 'boolean' },
  },
} as const;

export type CreateAnnouncementBody = {
  title: string;
  body: string;
  pinned?: boolean;
};
