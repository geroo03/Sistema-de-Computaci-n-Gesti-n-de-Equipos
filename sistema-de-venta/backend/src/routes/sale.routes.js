// ============================================
// RUTAS DE VENTAS
// ============================================

import { Router } from 'express';
import {
  getSales,
  getSale,
  createSale,
  deleteSale
} from '../controllers/sale.controller.js';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// GET /api/sales - Listar ventas (todos los roles)
router.get('/', getSales);

// GET /api/sales/:id - Obtener una venta
router.get('/:id', getSale);

// POST /api/sales - Registrar venta (ADMIN y EMPLOYEE)
router.post('/', authorizeRoles('ADMIN', 'EMPLOYEE'), createSale);

// DELETE /api/sales/:id - Eliminar venta (solo ADMIN)
router.delete('/:id', authorizeRoles('ADMIN'), deleteSale);

export default router;
