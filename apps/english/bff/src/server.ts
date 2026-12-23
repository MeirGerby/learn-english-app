import type { Hono } from 'hono';
import { getRequestListener } from '@learn-english/bff';
import app from './main.js';

// ורסל מזהה את נקודת הכניסה לפי הייבוא הישיר של הספרייה.
const honoApp: Hono = app;
export default getRequestListener(honoApp.fetch);
