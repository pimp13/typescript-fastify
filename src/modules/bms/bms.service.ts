import type {
  Building,
  ChargeFormula,
  Invoice,
  InvoiceStatus,
} from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { BmsError, listAccessibleBuildingIds } from './bms.access.js';
import type {
  AddMemberBody,
  AddOccupancyBody,
  CreateAnnouncementBody,
  CreateBuildingBody,
  CreateExpenseBody,
  CreatePaymentBody,
  CreatePeriodBody,
  CreateTicketBody,
  CreateUnitBody,
  UpdateBuildingBody,
  UpdateTicketBody,
} from './bms.schema.js';

function computeUnitCharge(
  building: Pick<Building, 'chargeFormula' | 'fixedFeePerUnit' | 'feePerSqm'>,
  unit: { areaSqm: number },
) {
  const formula: ChargeFormula = building.chargeFormula;
  if (formula === 'EQUAL') return building.fixedFeePerUnit;
  if (formula === 'BY_AREA') {
    return Math.round(unit.areaSqm * building.feePerSqm);
  }
  return (
    building.fixedFeePerUnit + Math.round(unit.areaSqm * building.feePerSqm)
  );
}

function refreshInvoiceStatus(invoice: {
  amount: number;
  paidAmount: number;
  status: InvoiceStatus;
  periodDueDate?: Date;
}): InvoiceStatus {
  if (invoice.paidAmount <= 0) {
    if (
      invoice.status !== 'DRAFT' &&
      invoice.periodDueDate &&
      invoice.periodDueDate.getTime() < Date.now()
    ) {
      return 'OVERDUE';
    }
    return invoice.status === 'DRAFT' ? 'DRAFT' : 'ISSUED';
  }
  if (invoice.paidAmount >= invoice.amount) return 'PAID';
  return 'PARTIALLY_PAID';
}

export async function listBuildingsForUser(userId: string) {
  const ids = await listAccessibleBuildingIds(userId);
  if (ids.length === 0) return [];

  const buildings = await prisma.building.findMany({
    where: { id: { in: ids } },
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { units: true } },
    },
  });

  return buildings.map((item) => ({
    ...item,
    unitCount: item._count.units,
  }));
}

export async function createBuilding(userId: string, data: CreateBuildingBody) {
  return prisma.$transaction(async (tx) => {
    const building = await tx.building.create({
      data: {
        name: data.name,
        address: data.address ?? '',
        chargeFormula: data.chargeFormula ?? 'HYBRID',
        fixedFeePerUnit: data.fixedFeePerUnit ?? 0,
        feePerSqm: data.feePerSqm ?? 0,
        lateFeePercent: data.lateFeePercent ?? 0,
      },
    });

    await tx.buildingMembership.create({
      data: {
        buildingId: building.id,
        userId,
        role: 'MANAGER',
      },
    });

    return building;
  });
}

export async function updateBuilding(id: string, data: UpdateBuildingBody) {
  return prisma.building.update({
    where: { id },
    data,
  });
}

export async function listUnits(buildingId: string) {
  return prisma.unit.findMany({
    where: { buildingId },
    orderBy: [{ floor: 'asc' }, { number: 'asc' }],
    include: {
      building: { select: { id: true, name: true } },
    },
  });
}

export async function createUnit(buildingId: string, data: CreateUnitBody) {
  return prisma.unit.create({
    data: {
      buildingId,
      number: data.number,
      floor: data.floor ?? null,
      areaSqm: data.areaSqm ?? 0,
      parkingCount: data.parkingCount ?? 0,
      storageCount: data.storageCount ?? 0,
    },
  });
}

export async function listMembers(buildingId: string) {
  return prisma.buildingMembership.findMany({
    where: { buildingId },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      building: { select: { id: true, name: true } },
    },
  });
}

export async function addMember(buildingId: string, data: AddMemberBody) {
  const user = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });
  if (!user) {
    throw new BmsError('کاربری با این ایمیل یافت نشد', 404);
  }

  return prisma.buildingMembership.upsert({
    where: {
      buildingId_userId: { buildingId, userId: user.id },
    },
    update: { role: data.role },
    create: {
      buildingId,
      userId: user.id,
      role: data.role,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      building: { select: { id: true, name: true } },
    },
  });
}

export async function listOccupancies(buildingId: string) {
  return prisma.unitOccupancy.findMany({
    where: { unit: { buildingId } },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      unit: { select: { id: true, number: true, buildingId: true } },
    },
  });
}

export async function addOccupancy(buildingId: string, data: AddOccupancyBody) {
  const unit = await prisma.unit.findFirst({
    where: { id: data.unitId, buildingId },
  });
  if (!unit) {
    throw new BmsError('واحد در این ساختمان یافت نشد', 404);
  }

  const user = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });
  if (!user) {
    throw new BmsError('کاربری با این ایمیل یافت نشد', 404);
  }

  await prisma.buildingMembership.upsert({
    where: {
      buildingId_userId: { buildingId, userId: user.id },
    },
    update: {},
    create: {
      buildingId,
      userId: user.id,
      role: 'RESIDENT',
    },
  });

  return prisma.unitOccupancy.upsert({
    where: {
      unitId_userId: { unitId: data.unitId, userId: user.id },
    },
    update: {
      type: data.type,
      isPrimary: data.isPrimary ?? true,
    },
    create: {
      unitId: data.unitId,
      userId: user.id,
      type: data.type,
      isPrimary: data.isPrimary ?? true,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      unit: { select: { id: true, number: true, buildingId: true } },
    },
  });
}

export async function listPeriods(buildingId: string) {
  const periods = await prisma.chargePeriod.findMany({
    where: { buildingId },
    orderBy: { yearMonth: 'desc' },
    include: { _count: { select: { invoices: true } } },
  });
  return periods.map((item) => ({
    ...item,
    invoiceCount: item._count.invoices,
  }));
}

export async function createPeriod(buildingId: string, data: CreatePeriodBody) {
  return prisma.chargePeriod.create({
    data: {
      buildingId,
      label: data.label,
      yearMonth: data.yearMonth,
      dueDate: new Date(data.dueDate),
      notes: data.notes,
      status: 'DRAFT',
    },
  });
}

export async function issuePeriod(buildingId: string, periodId: string) {
  const period = await prisma.chargePeriod.findFirst({
    where: { id: periodId, buildingId },
  });
  if (!period) {
    throw new BmsError('دوره یافت نشد', 404);
  }
  if (period.status !== 'DRAFT') {
    throw new BmsError('این دوره قبلاً صادر شده است');
  }

  const building = await prisma.building.findUniqueOrThrow({
    where: { id: buildingId },
  });
  const units = await prisma.unit.findMany({
    where: { buildingId, isActive: true },
  });

  const invoices = await prisma.$transaction(async (tx) => {
    const created: Invoice[] = [];
    for (const unit of units) {
      const amount = computeUnitCharge(building, unit);
      const invoice = await tx.invoice.create({
        data: {
          buildingId,
          unitId: unit.id,
          periodId: period.id,
          amount,
          paidAmount: 0,
          status: 'ISSUED',
          issuedAt: new Date(),
        },
      });
      created.push(invoice);
    }

    await tx.chargePeriod.update({
      where: { id: period.id },
      data: { status: 'ISSUED' },
    });

    return created;
  });

  const updatedPeriod = await prisma.chargePeriod.findUniqueOrThrow({
    where: { id: period.id },
  });

  return { period: updatedPeriod, invoices };
}

export async function listInvoices(buildingId: string) {
  return prisma.invoice.findMany({
    where: { buildingId },
    orderBy: { createdAt: 'desc' },
    include: {
      unit: { select: { id: true, number: true } },
      period: { select: { id: true, label: true, yearMonth: true } },
    },
  });
}

export async function listPayments(buildingId: string) {
  return prisma.payment.findMany({
    where: { buildingId },
    orderBy: { paidAt: 'desc' },
    include: {
      unit: { select: { id: true, number: true } },
    },
  });
}

export async function createPayment(
  buildingId: string,
  userId: string,
  data: CreatePaymentBody,
) {
  const unit = await prisma.unit.findFirst({
    where: { id: data.unitId, buildingId },
  });
  if (!unit) {
    throw new BmsError('واحد یافت نشد', 404);
  }

  return prisma.payment.create({
    data: {
      buildingId,
      unitId: data.unitId,
      amount: data.amount,
      method: data.method,
      note: data.note,
      status: 'PENDING',
      createdById: userId,
      ...(data.invoiceId
        ? {
            allocations: {
              create: {
                invoiceId: data.invoiceId,
                amount: data.amount,
              },
            },
          }
        : {}),
    },
    include: {
      unit: { select: { id: true, number: true } },
    },
  });
}

async function applyPaymentToInvoices(paymentId: string) {
  const payment = await prisma.payment.findUniqueOrThrow({
    where: { id: paymentId },
    include: { allocations: true },
  });

  let remaining = payment.amount;

  const targetInvoices =
    payment.allocations.length > 0
      ? await prisma.invoice.findMany({
          where: {
            id: { in: payment.allocations.map((item) => item.invoiceId) },
          },
          include: { period: true },
        })
      : await prisma.invoice.findMany({
          where: {
            buildingId: payment.buildingId,
            unitId: payment.unitId,
            status: { in: ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'] },
          },
          orderBy: { createdAt: 'asc' },
          include: { period: true },
        });

  for (const invoice of targetInvoices) {
    if (remaining <= 0) break;
    const due = invoice.amount - invoice.paidAmount;
    if (due <= 0) continue;
    const applied = Math.min(due, remaining);
    const paidAmount = invoice.paidAmount + applied;
    const status = refreshInvoiceStatus({
      amount: invoice.amount,
      paidAmount,
      status: invoice.status,
      periodDueDate: invoice.period.dueDate,
    });

    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { paidAmount, status },
    });

    const existing = payment.allocations.find(
      (item) => item.invoiceId === invoice.id,
    );
    if (!existing) {
      await prisma.paymentAllocation.create({
        data: {
          paymentId: payment.id,
          invoiceId: invoice.id,
          amount: applied,
        },
      });
    }

    remaining -= applied;
  }
}

export async function confirmPayment(buildingId: string, paymentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, buildingId },
  });
  if (!payment) {
    throw new BmsError('پرداخت یافت نشد', 404);
  }
  if (payment.status !== 'PENDING') {
    throw new BmsError('فقط پرداخت در انتظار قابل تأیید است');
  }

  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: 'CONFIRMED' },
  });

  await applyPaymentToInvoices(paymentId);

  return prisma.payment.findUniqueOrThrow({
    where: { id: paymentId },
    include: { unit: { select: { id: true, number: true } } },
  });
}

export async function rejectPayment(buildingId: string, paymentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, buildingId },
  });
  if (!payment) {
    throw new BmsError('پرداخت یافت نشد', 404);
  }
  if (payment.status !== 'PENDING') {
    throw new BmsError('فقط پرداخت در انتظار قابل رد است');
  }

  return prisma.payment.update({
    where: { id: paymentId },
    data: { status: 'REJECTED' },
    include: { unit: { select: { id: true, number: true } } },
  });
}

export async function listExpenses(buildingId: string) {
  return prisma.expense.findMany({
    where: { buildingId },
    orderBy: { spentAt: 'desc' },
  });
}

export async function createExpense(
  buildingId: string,
  data: CreateExpenseBody,
) {
  return prisma.expense.create({
    data: {
      buildingId,
      title: data.title,
      amount: data.amount,
      category: data.category,
      spentAt: new Date(data.spentAt),
      note: data.note,
      periodId: data.periodId,
    },
  });
}

export async function listTickets(buildingId: string) {
  return prisma.serviceTicket.findMany({
    where: { buildingId },
    orderBy: { createdAt: 'desc' },
    include: {
      unit: { select: { id: true, number: true } },
    },
  });
}

export async function createTicket(
  buildingId: string,
  userId: string,
  data: CreateTicketBody,
) {
  if (data.unitId) {
    const unit = await prisma.unit.findFirst({
      where: { id: data.unitId, buildingId },
    });
    if (!unit) {
      throw new BmsError('واحد یافت نشد', 404);
    }
  }

  return prisma.serviceTicket.create({
    data: {
      buildingId,
      unitId: data.unitId,
      title: data.title,
      description: data.description,
      priority: data.priority ?? 'MEDIUM',
      createdById: userId,
    },
    include: {
      unit: { select: { id: true, number: true } },
    },
  });
}

export async function updateTicket(
  buildingId: string,
  ticketId: string,
  data: UpdateTicketBody,
) {
  const ticket = await prisma.serviceTicket.findFirst({
    where: { id: ticketId, buildingId },
  });
  if (!ticket) {
    throw new BmsError('درخواست یافت نشد', 404);
  }

  return prisma.serviceTicket.update({
    where: { id: ticketId },
    data,
    include: {
      unit: { select: { id: true, number: true } },
    },
  });
}

export async function listAnnouncements(buildingId: string) {
  return prisma.announcement.findMany({
    where: { buildingId },
    orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createAnnouncement(
  buildingId: string,
  userId: string,
  data: CreateAnnouncementBody,
) {
  return prisma.announcement.create({
    data: {
      buildingId,
      title: data.title,
      body: data.body,
      pinned: data.pinned ?? false,
      createdById: userId,
    },
  });
}

export async function getOverview(buildingId: string) {
  const [confirmedPayments, expenses, outstanding, overdue, openTickets] =
    await Promise.all([
      prisma.payment.aggregate({
        where: { buildingId, status: 'CONFIRMED' },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { buildingId },
        _sum: { amount: true },
      }),
      prisma.invoice.findMany({
        where: {
          buildingId,
          status: { in: ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'] },
        },
        select: { amount: true, paidAmount: true },
      }),
      prisma.invoice.count({
        where: { buildingId, status: 'OVERDUE' },
      }),
      prisma.serviceTicket.count({
        where: {
          buildingId,
          status: { in: ['OPEN', 'IN_PROGRESS'] },
        },
      }),
    ]);

  const confirmed = confirmedPayments._sum.amount ?? 0;
  const expenseTotal = expenses._sum.amount ?? 0;
  const outstandingInvoices = outstanding.reduce(
    (sum, item) => sum + Math.max(item.amount - item.paidAmount, 0),
    0,
  );

  return {
    confirmedPayments: confirmed,
    expenses: expenseTotal,
    balance: confirmed - expenseTotal,
    outstandingInvoices,
    openTickets,
    overdueInvoices: overdue,
  };
}
