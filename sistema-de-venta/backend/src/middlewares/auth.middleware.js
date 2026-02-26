// ============================================
// MIDDLEWARE DE AUTENTICACIÓN JWT
// ============================================

import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';

/**
 * Middleware para verificar el token JWT
 * 
 * Extrae el token del header Authorization
 * Verifica que sea válido
 * Agrega los datos del usuario a req.user
 */
export const authenticateToken = async (req, res, next) => {
  try {
    // 1. Obtener el token del header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token no proporcionado. Acceso denegado.'
      });
    }

    // 2. Verificar el token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Buscar el usuario en la base de datos
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        business: true // Incluir datos del negocio
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Usuario no encontrado. Token inválido.'
      });
    }

    // 4. Agregar usuario al request para usar en controladores
    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      businessId: user.businessId,
      business: user.business
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expirado. Por favor inicia sesión nuevamente.'
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Token inválido. Acceso denegado.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Error al verificar autenticación.'
    });
  }
};

/**
 * Middleware para verificar roles específicos
 * 
 * Uso: authorizeRoles('ADMIN', 'ACCOUNTANT')
 */
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'No autenticado.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Acceso denegado. Se requiere rol: ${allowedRoles.join(' o ')}`
      });
    }

    next();
  };
};
