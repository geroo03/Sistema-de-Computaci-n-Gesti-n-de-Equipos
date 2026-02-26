// ============================================
// VENTAFÁCIL - SERVIDOR PRINCIPAL
// ============================================

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

// Importar rutas
import authRoutes from './src/routes/auth.routes.js';
import productRoutes from './src/routes/product.routes.js';
import saleRoutes from './src/routes/sale.routes.js';
import dashboardRoutes from './src/routes/dashboard.routes.js';
import accountingRoutes from './src/routes/accounting.routes.js';
import refundRoutes from './src/routes/refund.routes.js';

// Crear aplicación Express
const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// MIDDLEWARES GLOBALES
// ============================================

// CORS - Permitir peticiones desde el frontend
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174'
];

app.use(cors({
  origin: function(origin, callback) {
    // Permitir requests sin origin (como mobile apps o curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Permitir todos en desarrollo
    }
  },
  credentials: true
}));

// Parser de JSON
app.use(express.json());

// Parser de URL-encoded
app.use(express.urlencoded({ extended: true }));

// Logging de requests (solo en desarrollo)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ============================================
// RUTAS DE LA API
// ============================================

// Ruta de healthcheck
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'VentaFácil API está funcionando correctamente',
    timestamp: new Date().toISOString()
  });
});

// Rutas de la aplicación
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/refunds', refundRoutes);

// ============================================
// MANEJO DE ERRORES
// ============================================

// Ruta no encontrada (404)
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada',
    path: req.path
  });
});

// Manejador global de errores
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ============================================
// INICIAR SERVIDOR
// ============================================

app.listen(PORT, () => {
  console.log('');
  console.log('╔═══════════════════════════════════════╗');
  console.log('║     🚀 VENTAFÁCIL API SERVER        ║');
  console.log('╠═══════════════════════════════════════╣');
  console.log(`║  Puerto:      ${PORT.toString().padEnd(24)} ║`);
  console.log(`║  Entorno:     ${(process.env.NODE_ENV || 'development').padEnd(24)} ║`);
  console.log(`║  URL:         http://localhost:${PORT.toString().padEnd(15)} ║`);
  console.log('╚═══════════════════════════════════════╝');
  console.log('');
  console.log('📡 API lista para recibir peticiones...');
  console.log('');
});
