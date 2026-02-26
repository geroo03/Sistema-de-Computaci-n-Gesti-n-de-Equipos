// ============================================
// SEED - Datos iniciales de prueba
// ============================================

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Función para generar código de venta único
function generateSaleCode() {
  const numbers = Math.floor(10000 + Math.random() * 90000); // 5 dígitos
  return `VTA-${numbers}`;
}

async function main() {
  console.log('🌱 Iniciando seed de la base de datos...\n');

  // Limpiar datos existentes (en orden correcto por las relaciones)
  console.log('🧹 Limpiando datos existentes...');
  await prisma.refundItem.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
  await prisma.business.deleteMany();
  console.log('✅ Base de datos limpia');

  // 1. Crear negocio de demostración
  const business = await prisma.business.create({
    data: {
      name: 'Mi Tienda Demo',
      phone: '+54 11 1234-5678',
      address: 'Av. Corrientes 1234, CABA'
    }
  });
  console.log('✅ Negocio creado:', business.name);

  // 2. Crear usuarios
  const passwordHash = await bcrypt.hash('demo123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      passwordHash,
      name: 'Administrador',
      role: 'ADMIN',
      businessId: business.id
    }
  });
  console.log('✅ Usuario Admin creado:', admin.email);

  const employee = await prisma.user.create({
    data: {
      email: 'empleado@demo.com',
      passwordHash,
      name: 'Juan Empleado',
      role: 'EMPLOYEE',
      businessId: business.id
    }
  });
  console.log('✅ Usuario Empleado creado:', employee.email);

  const accountant = await prisma.user.create({
    data: {
      email: 'contador@demo.com',
      passwordHash,
      name: 'María Contadora',
      role: 'ACCOUNTANT',
      businessId: business.id
    }
  });
  console.log('✅ Usuario Contador creado:', accountant.email);

  // 3. Crear productos
  const products = await Promise.all([
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Laptop HP Pavilion',
        description: 'Laptop HP 15.6" Intel i5 8GB RAM 256GB SSD',
        price: 450000,
        stock: 10,
        category: 'Electrónica'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Mouse Logitech MX Master',
        description: 'Mouse inalámbrico ergonómico',
        price: 35000,
        stock: 25,
        category: 'Accesorios'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Teclado Mecánico Redragon',
        description: 'Teclado mecánico RGB switches blue',
        price: 28000,
        stock: 15,
        category: 'Accesorios'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Monitor LG 27"',
        description: 'Monitor IPS 27 pulgadas Full HD',
        price: 180000,
        stock: 8,
        category: 'Electrónica'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Auriculares Sony WH-1000XM5',
        description: 'Auriculares inalámbricos con cancelación de ruido',
        price: 95000,
        stock: 12,
        category: 'Audio'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Webcam Logitech C920',
        description: 'Webcam Full HD 1080p',
        price: 42000,
        stock: 20,
        category: 'Accesorios'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'SSD Samsung 1TB',
        description: 'Disco SSD NVMe M.2 1TB',
        price: 85000,
        stock: 18,
        category: 'Componentes'
      }
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: 'Cable HDMI 2.1',
        description: 'Cable HDMI 2.1 4K 120Hz 2 metros',
        price: 8500,
        stock: 50,
        category: 'Cables'
      }
    })
  ]);
  console.log('✅ Productos creados:', products.length);

  // No se crean ventas de prueba - el usuario hará sus propias pruebas

  console.log('\n═══════════════════════════════════════');
  console.log('🎉 Seed completado exitosamente!');
  console.log('═══════════════════════════════════════');
  console.log('\n📋 Credenciales de prueba:');
  console.log('┌─────────────────────────────────────┐');
  console.log('│  Admin:    admin@demo.com           │');
  console.log('│  Empleado: empleado@demo.com        │');
  console.log('│  Contador: contador@demo.com        │');
  console.log('│  Password: demo123 (para todos)     │');
  console.log('└─────────────────────────────────────┘\n');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
