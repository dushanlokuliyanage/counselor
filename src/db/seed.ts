import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { getDb } from './index';
import { adminUsers, availabilitySlots, services } from './schema';

// Load local .env / .env.local when running via `npm run db:seed` on Node 20.12+/22+
for (const envFile of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(envFile);
  } catch {
    // Ignore if file is absent and environment variables are already injected
  }
}

async function seed() {
  const db = getDb();

  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@yourdomain.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'ChangeMeToAStrongPassword123!';

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be provided for seeding.');
  }

  console.log('Seeding database...');

  // 1. Admin User (idempotent: skip if email already exists)
  const existingAdmins = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, adminEmail))
    .limit(1);

  if (existingAdmins.length === 0) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await db
      .insert(adminUsers)
      .values({
        email: adminEmail,
        passwordHash,
        role: 'admin',
      })
      .onConflictDoNothing({ target: adminUsers.email });
    console.log(`Created admin user: ${adminEmail}`);
  } else {
    console.log(`Admin user already exists, skipping: ${adminEmail}`);
  }

  // 2. Default Counseling Services (idempotent via onConflictDoNothing on unique slug)
  const defaultServices = [
    {
      title: 'Individual Therapy - 50 min',
      slug: 'individual-therapy-50-min',
      description:
        'A compassionate, one-on-one therapeutic space tailored to personal growth, emotional resilience, life transitions, and deeper self-understanding.',
      durationMinutes: 50,
      price: 165,
      allowsInPerson: true,
      allowsTelehealth: true,
      isActive: true,
    },
    {
      title: 'Couples Counseling - 60 min',
      slug: 'couples-counseling-60-min',
      description:
        'Evidence-based relational support helping partners strengthen communication, rebuild trust, and navigate life changes together with empathy.',
      durationMinutes: 60,
      price: 195,
      allowsInPerson: true,
      allowsTelehealth: true,
      isActive: true,
    },
    {
      title: 'Anxiety & Stress Management - 50 min',
      slug: 'anxiety-stress-management-50-min',
      description:
        'Practical cognitive-behavioral and mindfulness-informed strategies to calm overwhelm, ease persistent worry, and restore daily balance.',
      durationMinutes: 50,
      price: 165,
      allowsInPerson: true,
      allowsTelehealth: true,
      isActive: true,
    },
    {
      title: 'Free 15-Minute Consultation',
      slug: 'free-15-minute-consultation',
      description:
        'An introductory conversation to discuss your goals, ask questions about our therapeutic approach, and determine the best path forward.',
      durationMinutes: 15,
      price: 0,
      allowsInPerson: true,
      allowsTelehealth: true,
      isActive: true,
    },
  ];

  await db
    .insert(services)
    .values(defaultServices)
    .onConflictDoNothing({ target: services.slug });
  console.log('Verified default counseling services.');

  // 3. Default Mon-Fri Availability (09:00 - 17:00) if table is empty
  const [{ value: slotCount }] = await db
    .select({ value: count() })
    .from(availabilitySlots);

  if (slotCount === 0) {
    const weekdaySchedule = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
      dayOfWeek,
      startTime: '09:00',
      endTime: '17:00',
      isAvailable: true,
    }));
    await db.insert(availabilitySlots).values(weekdaySchedule);
    console.log('Inserted default Monday-Friday (09:00-17:00) availability schedule.');
  } else {
    console.log(`Availability schedule already contains ${slotCount} row(s), skipping.`);
  }

  console.log('Seed completed successfully.');
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  });
