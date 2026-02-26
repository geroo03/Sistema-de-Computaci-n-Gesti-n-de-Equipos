// ============================================
// RUTAS DE AUTENTICACIÓN
// ============================================

import { Router } from 'express';
import { 
  register, 
  login, 
  getMe, 
  createUser 
} from '../controllers/auth.controller.js';
import { authenticateToken, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Rutas públicas
router.post('/register', register);
router.post('/login', login);

// Rutas protegidas
router.get('/me', authenticateToken, getMe);

// Solo ADMIN puede crear usuarios
router.post('/users', authenticateToken, authorizeRoles('ADMIN'), createUser);

export default router;
