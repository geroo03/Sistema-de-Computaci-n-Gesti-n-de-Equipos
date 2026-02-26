// ============================================
// RUTAS DE DEVOLUCIONES
// ============================================

import { Router } from 'express';
import { 
  getRefunds, 
  getRefundsBySale, 
  createRefund 
} from '../controllers/refund.controller.js';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// GET /api/refunds - Listar devoluciones (admin y contador)
router.get('/', authorizeRoles(['ADMIN', 'ACCOUNTANT']), getRefunds);

// GET /api/refunds/sale/:saleId - Devoluciones de una venta
router.get('/sale/:saleId', getRefundsBySale);

// POST /api/refunds - Crear devolución (solo admin)
router.post('/', authorizeRoles(['ADMIN']), createRefund);

export default router;
