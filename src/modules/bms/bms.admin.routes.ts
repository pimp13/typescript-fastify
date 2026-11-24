import type { FastifyPluginAsync } from 'fastify';
import { Prisma } from '@prisma/client';
import { requireLogin } from '../../hooks/requireLogin.js';
import { assertBuildingAccess, BmsError } from './bms.access.js';
import {
  addMemberBodySchema,
  addOccupancyBodySchema,
  createAnnouncementBodySchema,
  createBuildingBodySchema,
  createExpenseBodySchema,
  createPaymentBodySchema,
  createPeriodBodySchema,
  createUnitBodySchema,
  updateBuildingBodySchema,
  updateTicketBodySchema,
  type AddMemberBody,
  type AddOccupancyBody,
  type CreateAnnouncementBody,
  type CreateBuildingBody,
  type CreateExpenseBody,
  type CreatePaymentBody,
  type CreatePeriodBody,
  type CreateUnitBody,
  type UpdateBuildingBody,
  type UpdateTicketBody,
} from './bms.schema.js';
import {
  addMember,
  addOccupancy,
  confirmPayment,
  createAnnouncement,
  createBuilding,
  createExpense,
  createPayment,
  createPeriod,
  createUnit,
  issuePeriod,
  rejectPayment,
  updateBuilding,
  updateTicket,
} from './bms.service.js';

function userId(request: { user: { sub: string } }) {
  return request.user.sub;
}

async function handleBmsError(error: unknown, reply: {
  code: (status: number) => { send: (body: unknown) => unknown };
}) {
  if (error instanceof BmsError) {
    return reply.code(error.statusCode).send({
      ok: false,
      message: error.message,
    });
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    return reply.code(409).send({
      ok: false,
      message: 'رکورد تکراری است',
    });
  }
  throw error;
}

const bmsAdminRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', requireLogin);

  app.post<{ Body: CreateBuildingBody }>(
    '/buildings',
    { schema: { body: createBuildingBodySchema } },
    async (request, reply) => {
      try {
        const building = await createBuilding(userId(request), request.body);
        return reply.code(201).send({
          ok: true,
          message: 'Building created',
          data: building,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.patch<{ Params: { id: string }; Body: UpdateBuildingBody }>(
    '/buildings/:id',
    { schema: { body: updateBuildingBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(userId(request), request.params.id, {
          managerOnly: true,
        });
        const building = await updateBuilding(request.params.id, request.body);
        return {
          ok: true,
          message: 'Building updated',
          data: building,
        };
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: CreateUnitBody }>(
    '/buildings/:buildingId/units',
    { schema: { body: createUnitBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const unit = await createUnit(
          request.params.buildingId,
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Unit created',
          data: unit,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: AddMemberBody }>(
    '/buildings/:buildingId/members',
    { schema: { body: addMemberBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const member = await addMember(
          request.params.buildingId,
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Member added',
          data: member,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: AddOccupancyBody }>(
    '/buildings/:buildingId/occupancies',
    { schema: { body: addOccupancyBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const occupancy = await addOccupancy(
          request.params.buildingId,
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Occupancy created',
          data: occupancy,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: CreatePeriodBody }>(
    '/buildings/:buildingId/periods',
    { schema: { body: createPeriodBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const period = await createPeriod(
          request.params.buildingId,
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Period created',
          data: period,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string; periodId: string } }>(
    '/buildings/:buildingId/periods/:periodId/issue',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const result = await issuePeriod(
          request.params.buildingId,
          request.params.periodId,
        );
        return {
          ok: true,
          message: 'Period issued',
          data: result,
        };
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: CreatePaymentBody }>(
    '/buildings/:buildingId/payments',
    { schema: { body: createPaymentBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const payment = await createPayment(
          request.params.buildingId,
          userId(request),
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Payment created',
          data: payment,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string; paymentId: string } }>(
    '/buildings/:buildingId/payments/:paymentId/confirm',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const payment = await confirmPayment(
          request.params.buildingId,
          request.params.paymentId,
        );
        return {
          ok: true,
          message: 'Payment confirmed',
          data: payment,
        };
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string; paymentId: string } }>(
    '/buildings/:buildingId/payments/:paymentId/reject',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const payment = await rejectPayment(
          request.params.buildingId,
          request.params.paymentId,
        );
        return {
          ok: true,
          message: 'Payment rejected',
          data: payment,
        };
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: CreateExpenseBody }>(
    '/buildings/:buildingId/expenses',
    { schema: { body: createExpenseBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const expense = await createExpense(
          request.params.buildingId,
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Expense created',
          data: expense,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.patch<{
    Params: { buildingId: string; ticketId: string };
    Body: UpdateTicketBody;
  }>(
    '/buildings/:buildingId/tickets/:ticketId',
    { schema: { body: updateTicketBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const ticket = await updateTicket(
          request.params.buildingId,
          request.params.ticketId,
          request.body,
        );
        return {
          ok: true,
          message: 'Ticket updated',
          data: ticket,
        };
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: CreateAnnouncementBody }>(
    '/buildings/:buildingId/announcements',
    { schema: { body: createAnnouncementBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
          { managerOnly: true },
        );
        const announcement = await createAnnouncement(
          request.params.buildingId,
          userId(request),
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Announcement created',
          data: announcement,
        });
      } catch (error) {
        return handleBmsError(error, reply);
      }
    },
  );
};

export default bmsAdminRoutes;
