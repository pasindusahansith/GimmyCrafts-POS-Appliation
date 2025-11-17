import { getDatabase } from './index';

export async function initializeDatabase() {
  try {
    // This will trigger initialization in db/index.ts
    await getDatabase();
    return true;
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

