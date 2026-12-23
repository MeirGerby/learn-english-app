import { getRequestListener } from '@learn-english/bff';
import app from './main.js';

export default getRequestListener(app.fetch);
