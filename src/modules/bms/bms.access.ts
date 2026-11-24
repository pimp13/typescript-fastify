import type { BuildingMemberRole, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

export class BmsError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'BmsError';
    this.statusCode = statusCode;
  }
}

const managerRoles: BuildingMemberRole[] = ['MANAGER', 'BOARD'];

export async function getSystemRole(userId: string): Promise<Role | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, isActive: true },
  });
  if (!user?.isActive) return null;
  return user.role;
}

export async function assertBuildingAccess(
  userId: string,
  buildingId: string,
  options?: { managerOnly?: boolean },
) {
  const systemRole = await getSystemRole(userId);
  if (systemRole === 'SUPER_ADMIN' || systemRole === 'ADMIN_GENERAL') {
    return { role: 'MANAGER' as BuildingMemberRole, system: true };
  }

  const membership = await prisma.buildingMembership.findUnique({
    where: {
      buildingId_userId: { buildingId, userId },
    },
  });

  if (!membership) {
    throw new BmsError('دسترسی به این ساختمان ندارید', 403);
  }

  if (
    options?.managerOnly &&
    !managerRoles.includes(membership.role)
  ) {
    throw new BmsError('فقط مدیر/هیئت‌مدیره مجاز است', 403);
  }

  return { role: membership.role, system: false };
}

export async function listAccessibleBuildingIds(userId: string) {
  const systemRole = await getSystemRole(userId);
  if (systemRole === 'SUPER_ADMIN' || systemRole === 'ADMIN_GENERAL') {
    const buildings = await prisma.building.findMany({
      select: { id: true },
      orderBy: { name: 'asc' },
    });
    return buildings.map((item) => item.id);
  }

  const memberships = await prisma.buildingMembership.findMany({
    where: { userId },
    select: { buildingId: true },
  });
  return memberships.map((item) => item.buildingId);
}
