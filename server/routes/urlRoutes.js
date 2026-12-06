import { Router } from 'express';
import {
  shortenUrl,
  redirectUrl,
  getUrlStats,
  healthCheck,
} from '../controllers/urlController.js';

const router = Router();

router.get('/api/health', healthCheck);
router.post('/api/shorten', shortenUrl);
router.get('/api/stats/:code', getUrlStats);
router.get('/:code', redirectUrl);

export default router;
