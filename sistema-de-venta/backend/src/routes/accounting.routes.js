// ============================================
// RUTAS DE CONTABILIDAD
// ============================================

import { Router } from 'express';
import {
  getReport,
  saveNotes,
  getNotes,
  exportData
} from '../controllers/accounting.controller.js';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// GET /api/accounting/report - Generar reporte (ADMIN y ACCOUNTANT)
router.get('/report', authorizeRoles('ADMIN', 'ACCOUNTANT'), getReport);

// POST /api/accounting/notes - Guardar notas (ADMIN y ACCOUNTANT)
router.post('/notes', authorizeRoles('ADMIN', 'ACCOUNTANT'), saveNotes);

// GET /api/accounting/notes - Obtener notas (ADMIN y ACCOUNTANT)
router.get('/notes', authorizeRoles('ADMIN', 'ACCOUNTANT'), getNotes);

// GET /api/accounting/export - Exportar datos para PDF (ADMIN y ACCOUNTANT)
router.get('/export', authorizeRoles('ADMIN', 'ACCOUNTANT'), exportData);

export default router;
