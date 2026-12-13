import type { Hono } from 'hono';
import { handle } from 'hono/vercel';
import app from './main.js';

const honoApp: Hono = app;

export default handle(honoApp);
