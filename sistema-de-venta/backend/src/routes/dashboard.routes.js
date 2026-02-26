// ============================================
// RUTAS DE DASHBOARD
// ============================================

import { Router } from 'express';
import {
  getStats,
  getChartData,
  getTopProducts,
  getRecentSales
} from '../controllers/dashboard.controller.js';
import { authenticateToken } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// GET /api/dashboard/stats - Estadísticas generales
router.get('/stats', getStats);

// GET /api/dashboard/chart-data - Datos para gráficos
router.get('/chart-data', getChartData);

// GET /api/dashboard/top-products - Productos más vendidos
router.get('/top-products', getTopProducts);

// GET /api/dashboard/recent-sales - Últimas ventas
router.get('/recent-sales', getRecentSales);

export default router;
