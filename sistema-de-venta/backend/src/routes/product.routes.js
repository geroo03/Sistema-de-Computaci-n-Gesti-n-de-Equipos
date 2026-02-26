// ============================================
// RUTAS DE PRODUCTOS
// ============================================

import { Router } from 'express';
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  updateStock
} from '../controllers/product.controller.js';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticateToken);

// GET /api/products - Listar productos (todos los roles)
router.get('/', getProducts);

// GET /api/products/:id - Obtener un producto
router.get('/:id', getProduct);

// POST /api/products - Crear producto (ADMIN y EMPLOYEE)
router.post('/', authorizeRoles('ADMIN', 'EMPLOYEE'), createProduct);

// PUT /api/products/:id - Actualizar producto (ADMIN y EMPLOYEE)
router.put('/:id', authorizeRoles('ADMIN', 'EMPLOYEE'), updateProduct);

// DELETE /api/products/:id - Eliminar producto (solo ADMIN)
router.delete('/:id', authorizeRoles('ADMIN'), deleteProduct);

// PATCH /api/products/:id/stock - Actualizar stock (ADMIN y EMPLOYEE)
router.patch('/:id/stock', authorizeRoles('ADMIN', 'EMPLOYEE'), updateStock);

export default router;
