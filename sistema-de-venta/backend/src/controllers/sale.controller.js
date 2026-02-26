// ============================================
// CONTROLADOR DE VENTAS
// ============================================

import prisma from '../utils/prisma.js';

/**
 * Genera un código de venta único (VTA-XXXXX)
 */
async function generateUniqueSaleCode(businessId) {
  let code;
  let exists = true;
  
  while (exists) {
    const numbers = Math.floor(10000 + Math.random() * 90000); // 5 dígitos
    code = `VTA-${numbers}`;
    
    // Verificar si ya existe en este negocio
    const existing = await prisma.sale.findFirst({
      where: { businessId, saleCode: code }
    });
    
    exists = !!existing;
  }
  
  return code;
}

/**
 * GET /api/sales
 * Listar ventas con filtros opcionales
 */
export const getSales = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { startDate, endDate, paymentMethod, search, page = 1, limit = 50 } = req.query;

    // Construir filtros
    const where = { businessId };

    // Filtro por fecha
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    // Filtro por método de pago
    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    // Filtro de búsqueda (código de venta o nombre de cliente)
    if (search) {
      where.OR = [
        { saleCode: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Obtener ventas con items y productos
    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          items: {
            include: {
              product: {
                select: { name: true }
              }
            }
          },
          user: {
            select: { name: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.sale.count({ where })
    ]);

    // Formatear datos para frontend
    const formattedSales = sales.map(sale => ({
      id: sale.id,
      saleCode: sale.saleCode,
      customerName: sale.customerName,
      isRefunded: sale.isRefunded,
      total: parseFloat(sale.total),
      paymentMethod: sale.paymentMethod,
      notes: sale.notes,
      createdAt: sale.createdAt,
      date: sale.createdAt.toISOString(),
      seller: sale.user.name,
      items: sale.items.map(item => ({
        productId: item.productId,
        productName: item.product.name,
        quantity: item.quantity,
        price: parseFloat(item.unitPrice),
        total: parseFloat(item.subtotal)
      }))
    }));

    res.json({
      success: true,
      data: formattedSales,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error obteniendo ventas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ventas'
    });
  }
};

/**
 * GET /api/sales/:id
 * Obtener una venta específica
 */
export const getSale = async (req, res) => {
  try {
    const { id } = req.params;
    const businessId = req.user.businessId;

    const sale = await prisma.sale.findFirst({
      where: { id, businessId },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, category: true }
            }
          }
        },
        user: {
          select: { name: true, email: true }
        }
      }
    });

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Venta no encontrada'
      });
    }

    res.json({
      success: true,
      data: {
        id: sale.id,
        saleCode: sale.saleCode,
        customerName: sale.customerName,
        isRefunded: sale.isRefunded,
        total: parseFloat(sale.total),
        paymentMethod: sale.paymentMethod,
        notes: sale.notes,
        createdAt: sale.createdAt,
        seller: sale.user,
        items: sale.items.map(item => ({
          productId: item.productId,
          productName: item.product.name,
          category: item.product.category,
          quantity: item.quantity,
          price: parseFloat(item.unitPrice),
          total: parseFloat(item.subtotal)
        }))
      }
    });

  } catch (error) {
    console.error('Error obteniendo venta:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener venta'
    });
  }
};

/**
 * POST /api/sales
 * Registrar una nueva venta
 */
export const createSale = async (req, res) => {
  try {
    const { items, paymentMethod, notes, customerName } = req.body;
    const businessId = req.user.businessId;
    const userId = req.user.id;

    // Validaciones básicas
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Debe incluir al menos un producto'
      });
    }

    if (!paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Método de pago es requerido'
      });
    }

    // Validar método de pago
    const validMethods = ['CASH', 'DEBIT_CARD', 'CREDIT_CARD', 'BANK_TRANSFER'];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Método de pago inválido'
      });
    }

    // Obtener productos y validar stock
    const productIds = items.map(item => item.productId);
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        businessId
      }
    });

    // Verificar que todos los productos existan
    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Uno o más productos no encontrados'
      });
    }

    // Verificar stock suficiente
    const productMap = new Map(products.map(p => [p.id, p]));
    const stockErrors = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (product.stock < item.quantity) {
        stockErrors.push({
          product: product.name,
          available: product.stock,
          requested: item.quantity
        });
      }
    }

    if (stockErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock insuficiente',
        errors: stockErrors
      });
    }

    // Calcular totales y crear venta en transacción
    const saleCode = await generateUniqueSaleCode(businessId);
    
    const result = await prisma.$transaction(async (tx) => {
      // Preparar items de venta
      const saleItems = items.map(item => {
        const product = productMap.get(item.productId);
        const unitPrice = parseFloat(product.price);
        const subtotal = unitPrice * item.quantity;
        return {
          productId: item.productId,
          quantity: item.quantity,
          unitPrice,
          subtotal
        };
      });

      // Calcular total
      const total = saleItems.reduce((sum, item) => sum + item.subtotal, 0);

      // Crear la venta
      const sale = await tx.sale.create({
        data: {
          businessId,
          userId,
          saleCode,
          customerName: customerName || null,
          total,
          paymentMethod,
          notes: notes || null,
          items: {
            create: saleItems
          }
        },
        include: {
          items: {
            include: {
              product: {
                select: { name: true }
              }
            }
          }
        }
      });

      // Actualizar stock de productos
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        });
      }

      return sale;
    });

    res.status(201).json({
      success: true,
      message: 'Venta registrada exitosamente',
      data: {
        id: result.id,
        saleCode: result.saleCode,
        customerName: result.customerName,
        total: parseFloat(result.total),
        paymentMethod: result.paymentMethod,
        createdAt: result.createdAt,
        date: result.createdAt.toISOString(),
        items: result.items.map(item => ({
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity,
          price: parseFloat(item.unitPrice),
          total: parseFloat(item.subtotal)
        }))
      }
    });

  } catch (error) {
    console.error('Error creando venta:', error);
    res.status(500).json({
      success: false,
      message: 'Error al registrar venta'
    });
  }
};

/**
 * DELETE /api/sales/:id
 * Eliminar una venta (solo ADMIN)
 */
export const deleteSale = async (req, res) => {
  try {
    const { id } = req.params;
    const businessId = req.user.businessId;

    // Verificar que existe
    const sale = await prisma.sale.findFirst({
      where: { id, businessId },
      include: { items: true }
    });

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Venta no encontrada'
      });
    }

    // Eliminar venta (los items se eliminan en cascada)
    // Opcional: restaurar stock
    await prisma.$transaction(async (tx) => {
      // Restaurar stock
      for (const item of sale.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
      }

      // Eliminar venta
      await tx.sale.delete({
        where: { id }
      });
    });

    res.json({
      success: true,
      message: 'Venta eliminada y stock restaurado'
    });

  } catch (error) {
    console.error('Error eliminando venta:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar venta'
    });
  }
};
