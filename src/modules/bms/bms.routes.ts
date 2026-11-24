import type { FastifyPluginAsync } from 'fastify';
import { requireLogin } from '../../hooks/requireLogin.js';
import { assertBuildingAccess, BmsError } from './bms.access.js';
import {
  createTicketBodySchema,
  type CreateTicketBody,
} from './bms.schema.js';
import {
  createTicket,
  getOverview,
  listAnnouncements,
  listBuildingsForUser,
  listExpenses,
  listInvoices,
  listMembers,
  listOccupancies,
  listPayments,
  listPeriods,
  listTickets,
  listUnits,
} from './bms.service.js';

function userId(request: { user: { sub: string } }) {
  return request.user.sub;
}

const bmsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', requireLogin);

  app.get('/buildings', async (request) => ({
    ok: true,
    message: 'Buildings fetched',
    data: await listBuildingsForUser(userId(request)),
  }));

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/overview',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Overview fetched',
          data: await getOverview(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply.code(error.statusCode).send({
            ok: false,
            message: error.message,
          });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/units',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Units fetched',
          data: await listUnits(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/members',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Members fetched',
          data: await listMembers(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/occupancies',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Occupancies fetched',
          data: await listOccupancies(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/periods',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Periods fetched',
          data: await listPeriods(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/invoices',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Invoices fetched',
          data: await listInvoices(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/payments',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Payments fetched',
          data: await listPayments(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/expenses',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Expenses fetched',
          data: await listExpenses(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/tickets',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Tickets fetched',
          data: await listTickets(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.post<{ Params: { buildingId: string }; Body: CreateTicketBody }>(
    '/buildings/:buildingId/tickets',
    { schema: { body: createTicketBodySchema } },
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        const ticket = await createTicket(
          request.params.buildingId,
          userId(request),
          request.body,
        );
        return reply.code(201).send({
          ok: true,
          message: 'Ticket created',
          data: ticket,
        });
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );

  app.get<{ Params: { buildingId: string } }>(
    '/buildings/:buildingId/announcements',
    async (request, reply) => {
      try {
        await assertBuildingAccess(
          userId(request),
          request.params.buildingId,
        );
        return {
          ok: true,
          message: 'Announcements fetched',
          data: await listAnnouncements(request.params.buildingId),
        };
      } catch (error) {
        if (error instanceof BmsError) {
          return reply
            .code(error.statusCode)
            .send({ ok: false, message: error.message });
        }
        throw error;
      }
    },
  );
};

export default bmsRoutes;
