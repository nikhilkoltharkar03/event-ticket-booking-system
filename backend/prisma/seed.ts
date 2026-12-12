import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(18, 30, 0, 0);
  return date;
}

async function seed(): Promise<void> {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@eventhub.dev' },
    update: {
      name: 'Admin Craftsperson',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
    create: {
      name: 'Admin Craftsperson',
      email: 'admin@eventhub.dev',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@eventhub.dev' },
    update: {
      name: 'Demo Attendee',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
    create: {
      name: 'Demo Attendee',
      email: 'user@eventhub.dev',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const events = [
    {
      eventCode: 'CONC-2026-01',
      name: 'Arijit Live Symphony',
      venue: 'Mumbai Jio Garden',
      category: 'concert',
      dateTime: daysFromNow(7),
      ticketPrice: 49.99,
      seatsAvailable: 150,
    },
    {
      eventCode: 'CONF-2026-02',
      name: 'Software Craftsmanship Summit',
      venue: 'Ahmedabad Convention Center',
      category: 'conference',
      dateTime: daysFromNow(12),
      ticketPrice: 129.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Premier Cricket T20 Derby',
      venue: 'Narendra Modi Stadium',
      category: 'sports',
      dateTime: daysFromNow(16),
      ticketPrice: 35.0,
      seatsAvailable: 4,
    },
    {
      eventCode: 'THT-2026-04',
      name: 'Hamlet: Modern Revival',
      venue: 'Royal Opera House',
      category: 'theatre',
      dateTime: daysFromNow(21),
      ticketPrice: 45.5,
      seatsAvailable: 65,
    },
    {
      eventCode: 'CONC-2026-05',
      name: 'Midnight Jazz Unplugged',
      venue: 'Blue Note Lounge',
      category: 'concert',
      dateTime: daysFromNow(25),
      ticketPrice: 29.99,
      seatsAvailable: 0,
    },
    {
      eventCode: 'CONF-2026-06',
      name: 'AI & Full-Stack Engineering Expo',
      venue: 'Bengaluru Tech Park',
      category: 'conference',
      dateTime: daysFromNow(32),
      ticketPrice: 89.99,
      seatsAvailable: 200,
    },
    {
      eventCode: 'THT-2026-07',
      name: 'Classical Symphony Gala',
      venue: 'Grand Auditorium',
      category: 'theatre',
      dateTime: daysFromNow(-3),
      ticketPrice: 55.0,
      seatsAvailable: 40,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  console.log(
    `Seeded users (${admin.email} [${admin.role}], ${user.email} [${user.role}]) and ${events.length} events.`,
  );
}

seed()
  .catch((error) => {
    console.error('Failed to seed database:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
