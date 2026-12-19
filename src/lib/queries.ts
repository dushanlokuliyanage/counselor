import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { services, type Service } from '@/db/schema';

export async function getActiveServicesSafe(): Promise<Service[]> {
  if (!process.env.DATABASE_URL) {
    return [];
  }
  try {
    const db = getDb();
    return await db
      .select()
      .from(services)
      .where(eq(services.isActive, true))
      .orderBy(asc(services.id));
  } catch (error) {
    console.warn('Could not load active services from database:', error);
    return [];
  }
}
