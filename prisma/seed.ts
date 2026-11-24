import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const defaultBoards = [
  {
    slug: 'b',
    title: 'Random',
    description: 'The place for everything and nothing.',
    isNsfw: true,
    isWorksafe: false,
    forceImage: false,
    sortOrder: 1,
  },
  {
    slug: 'g',
    title: 'Technology',
    description: 'Hardware, software, and the future of computing.',
    isNsfw: false,
    isWorksafe: true,
    forceImage: false,
    sortOrder: 2,
  },
  {
    slug: 'a',
    title: 'Anime & Manga',
    description: 'Discussions about anime, manga, and related media.',
    isNsfw: false,
    isWorksafe: true,
    forceImage: false,
    sortOrder: 3,
  },
  {
    slug: 'mu',
    title: 'Music',
    description: 'Share tracks, scenes, and sonic rabbit holes.',
    isNsfw: false,
    isWorksafe: true,
    forceImage: false,
    sortOrder: 4,
  },
  {
    slug: 'biz',
    title: 'Business & Finance',
    description: 'Markets, startups, and capital allocation debates.',
    isNsfw: false,
    isWorksafe: true,
    forceImage: false,
    sortOrder: 5,
  },
];

async function seedBms(adminId: string) {
  const residentPassword = await bcrypt.hash('resident123', 10);

  const resident = await prisma.user.upsert({
    where: { email: 'resident@funlife.local' },
    update: {
      name: 'علی رضایی',
      password: residentPassword,
      isActive: true,
      role: 'USER',
    },
    create: {
      email: 'resident@funlife.local',
      name: 'علی رضایی',
      password: residentPassword,
      role: 'USER',
      isActive: true,
    },
  });

  const building = await prisma.building.upsert({
    where: { id: 'seed-building-demo' },
    update: {
      name: 'مجتمع نمونه آفتاب',
      address: 'تهران، خیابان نمونه، پلاک ۱۲',
      chargeFormula: 'HYBRID',
      fixedFeePerUnit: 2_000_000,
      feePerSqm: 50_000,
      lateFeePercent: 5,
      isActive: true,
    },
    create: {
      id: 'seed-building-demo',
      name: 'مجتمع نمونه آفتاب',
      address: 'تهران، خیابان نمونه، پلاک ۱۲',
      chargeFormula: 'HYBRID',
      fixedFeePerUnit: 2_000_000,
      feePerSqm: 50_000,
      lateFeePercent: 5,
      isActive: true,
    },
  });

  await prisma.buildingMembership.upsert({
    where: {
      buildingId_userId: { buildingId: building.id, userId: adminId },
    },
    update: { role: 'MANAGER' },
    create: {
      buildingId: building.id,
      userId: adminId,
      role: 'MANAGER',
    },
  });

  await prisma.buildingMembership.upsert({
    where: {
      buildingId_userId: { buildingId: building.id, userId: resident.id },
    },
    update: { role: 'RESIDENT' },
    create: {
      buildingId: building.id,
      userId: resident.id,
      role: 'RESIDENT',
    },
  });

  const unitSpecs = [
    { number: '101', floor: 1, areaSqm: 95 },
    { number: '102', floor: 1, areaSqm: 110 },
    { number: '201', floor: 2, areaSqm: 120 },
    { number: '202', floor: 2, areaSqm: 85 },
  ];

  const units = [];
  for (const spec of unitSpecs) {
    const unit = await prisma.unit.upsert({
      where: {
        buildingId_number: {
          buildingId: building.id,
          number: spec.number,
        },
      },
      update: {
        floor: spec.floor,
        areaSqm: spec.areaSqm,
        parkingCount: 1,
        isActive: true,
      },
      create: {
        buildingId: building.id,
        number: spec.number,
        floor: spec.floor,
        areaSqm: spec.areaSqm,
        parkingCount: 1,
        storageCount: 0,
        isActive: true,
      },
    });
    units.push(unit);
  }

  await prisma.unitOccupancy.upsert({
    where: {
      unitId_userId: { unitId: units[0].id, userId: resident.id },
    },
    update: { type: 'OWNER', isPrimary: true },
    create: {
      unitId: units[0].id,
      userId: resident.id,
      type: 'OWNER',
      isPrimary: true,
    },
  });

  const period = await prisma.chargePeriod.upsert({
    where: {
      buildingId_yearMonth: {
        buildingId: building.id,
        yearMonth: '1404-08',
      },
    },
    update: {
      label: 'شارژ آبان ۱۴۰۴',
      dueDate: new Date('2025-11-20'),
      status: 'DRAFT',
      notes: 'دوره نمونه seed',
    },
    create: {
      buildingId: building.id,
      label: 'شارژ آبان ۱۴۰۴',
      yearMonth: '1404-08',
      dueDate: new Date('2025-11-20'),
      status: 'DRAFT',
      notes: 'دوره نمونه seed',
    },
  });

  const existingInvoices = await prisma.invoice.count({
    where: { periodId: period.id },
  });

  if (existingInvoices === 0 && period.status === 'DRAFT') {
    for (const unit of units) {
      const amount =
        building.fixedFeePerUnit + Math.round(unit.areaSqm * building.feePerSqm);
      await prisma.invoice.create({
        data: {
          buildingId: building.id,
          unitId: unit.id,
          periodId: period.id,
          amount,
          paidAmount: 0,
          status: 'ISSUED',
          issuedAt: new Date(),
        },
      });
    }
    await prisma.chargePeriod.update({
      where: { id: period.id },
      data: { status: 'ISSUED' },
    });
  }

  await prisma.expense.createMany({
    data: [
      {
        buildingId: building.id,
        title: 'سرویس آسانسور',
        amount: 8_000_000,
        category: 'نگهداری',
        spentAt: new Date('2025-11-01'),
        note: 'بازدید ماهانه',
        periodId: period.id,
      },
      {
        buildingId: building.id,
        title: 'حقوق سرایدار',
        amount: 25_000_000,
        category: 'پرسنل',
        spentAt: new Date('2025-11-05'),
      },
    ],
    skipDuplicates: true,
  });

  const openTickets = await prisma.serviceTicket.count({
    where: { buildingId: building.id },
  });
  if (openTickets === 0) {
    await prisma.serviceTicket.create({
      data: {
        buildingId: building.id,
        unitId: units[0].id,
        title: 'نشتی شیر آب آشپزخانه',
        description: 'از دیروز نشتی دارد، لطفاً پیگیری شود.',
        priority: 'HIGH',
        status: 'OPEN',
        createdById: resident.id,
      },
    });
  }

  const announcements = await prisma.announcement.count({
    where: { buildingId: building.id },
  });
  if (announcements === 0) {
    await prisma.announcement.create({
      data: {
        buildingId: building.id,
        title: 'قطع آب روز پنجشنبه',
        body: 'به اطلاع می‌رساند روز پنجشنبه از ساعت ۱۰ تا ۱۴ آب ساختمان قطع خواهد بود.',
        pinned: true,
        createdById: adminId,
      },
    });
  }

  console.log('BMS demo ready:', {
    building: building.name,
    units: units.map((item) => item.number).join(', '),
    resident: resident.email,
    period: period.yearMonth,
  });
}

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL ?? 'admin@funlife.local';
  const password = process.env.SUPER_ADMIN_PASSWORD ?? 'admin123';
  const name = process.env.SUPER_ADMIN_NAME ?? 'Super Admin';

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      role: 'SUPER_ADMIN',
      name,
      password: hashedPassword,
      isActive: true,
    },
    create: {
      email,
      name,
      password: hashedPassword,
      role: 'SUPER_ADMIN',
      isActive: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });

  for (const board of defaultBoards) {
    await prisma.board.upsert({
      where: { slug: board.slug },
      update: {
        title: board.title,
        description: board.description,
        isNsfw: board.isNsfw,
        isWorksafe: board.isWorksafe,
        forceImage: board.forceImage,
        sortOrder: board.sortOrder,
        isActive: true,
      },
      create: board,
    });
  }

  await seedBms(user.id);

  console.log('Super admin ready:', user);
  console.log(
    'Boards ready:',
    defaultBoards.map((board) => `/${board.slug}/`).join(' '),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
