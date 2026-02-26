// ============================================
// CONTROLADOR DE DEVOLUCIONES
// ============================================

import prisma from '../utils/prisma.js';

/**
 * GET /api/refunds
 * Listar todas las devoluciones
 */
export const getRefunds = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { page = 1, limit = 50 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [refunds, total] = await Promise.all([
      prisma.refund.findMany({
        where: { businessId },
        include: {
          sale: {
            select: { saleCode: true, customerName: true, total: true }
          },
          user: {
            select: { name: true }
          },
          items: {
            include: {
              product: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.refund.count({ where: { businessId } })
    ]);

    const formattedRefunds = refunds.map(refund => ({
      id: refund.id,
      saleCode: refund.sale.saleCode,
      customerName: refund.sale.customerName,
      originalTotal: parseFloat(refund.sale.total),
      totalRefunded: parseFloat(refund.totalRefunded),
      reason: refund.reason,
      createdAt: refund.createdAt,
      processedBy: refund.user.name,
      items: refund.items.map(item => ({
        productId: item.productId,
        productName: item.product.name,
        quantity: item.quantity,
        unitPrice: parseFloat(item.unitPrice),
        subtotal: parseFloat(item.subtotal)
      }))
    }));

    res.json({
      success: true,
      data: formattedRefunds,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Error obteniendo devoluciones:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener devoluciones'
    });
  }
};

/**
 * GET /api/refunds/sale/:saleId
 * Obtener devoluciones de una venta específica
 */
export const getRefundsBySale = async (req, res) => {
  try {
    const { saleId } = req.params;
    const businessId = req.user.businessId;

    const refunds = await prisma.refund.findMany({
      where: { 
        saleId,
        businessId 
      },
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
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: refunds.map(refund => ({
        id: refund.id,
        totalRefunded: parseFloat(refund.totalRefunded),
        reason: refund.reason,
        createdAt: refund.createdAt,
        processedBy: refund.user.name,
        items: refund.items.map(item => ({
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unitPrice),
          subtotal: parseFloat(item.subtotal)
        }))
      }))
    });

  } catch (error) {
    console.error('Error obteniendo devoluciones de venta:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener devoluciones'
    });
  }
};

/**
 * POST /api/refunds
 * Crear una devolución (parcial o total)
 */
export const createRefund = async (req, res) => {
  try {
    const { saleId, items, reason } = req.body;
    const businessId = req.user.businessId;
    const userId = req.user.id;

    // Validaciones
    if (!saleId) {
      return res.status(400).json({
        success: false,
        message: 'ID de venta es requerido'
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Debe especificar al menos un producto a devolver'
      });
    }

    // Obtener la venta original
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, businessId },
      include: {
        items: {
          include: {
            product: true
          }
        },
        refunds: {
          include: {
            items: true
          }
        }
      }
    });

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: 'Venta no encontrada'
      });
    }

    // Calcular cantidades ya devueltas por producto
    const refundedQuantities = new Map();
    for (const refund of sale.refunds) {
      for (const item of refund.items) {
        const current = refundedQuantities.get(item.productId) || 0;
        refundedQuantities.set(item.productId, current + item.quantity);
      }
    }

    // Validar que no se devuelva más de lo vendido
    const errors = [];
    const refundItems = [];

    for (const refundRequest of items) {
      const saleItem = sale.items.find(i => i.productId === refundRequest.productId);
      
      if (!saleItem) {
        errors.push(`Producto ${refundRequest.productId} no está en la venta`);
        continue;
      }

      const alreadyRefunded = refundedQuantities.get(refundRequest.productId) || 0;
      const available = saleItem.quantity - alreadyRefunded;

      if (refundRequest.quantity > available) {
        errors.push(`Solo puede devolver ${available} unidades de ${saleItem.product.name}`);
        continue;
      }

      refundItems.push({
        productId: refundRequest.productId,
        quantity: refundRequest.quantity,
        unitPrice: parseFloat(saleItem.unitPrice),
        subtotal: parseFloat(saleItem.unitPrice) * refundRequest.quantity
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Error en la devolución',
        errors
      });
    }

    // Calcular total de devolución
    const totalRefunded = refundItems.reduce((sum, item) => sum + item.subtotal, 0);

    // Crear devolución en transacción
    const result = await prisma.$transaction(async (tx) => {
      // Crear la devolución
      const refund = await tx.refund.create({
        data: {
          saleId,
          businessId,
          userId,
          totalRefunded,
          reason: reason || 'Sin especificar',
          items: {
            create: refundItems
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

      // Restaurar stock de productos
      for (const item of refundItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
      }

      // Verificar si la venta está completamente devuelta
      const allRefundedQuantities = new Map(refundedQuantities);
      for (const item of refundItems) {
        const current = allRefundedQuantities.get(item.productId) || 0;
        allRefundedQuantities.set(item.productId, current + item.quantity);
      }

      let isFullyRefunded = true;
      for (const saleItem of sale.items) {
        const refunded = allRefundedQuantities.get(saleItem.productId) || 0;
        if (refunded < saleItem.quantity) {
          isFullyRefunded = false;
          break;
        }
      }

      // Marcar venta como devuelta si corresponde
      if (isFullyRefunded) {
        await tx.sale.update({
          where: { id: saleId },
          data: { isRefunded: true }
        });
      }

      return refund;
    });

    res.status(201).json({
      success: true,
      message: 'Devolución procesada exitosamente',
      data: {
        id: result.id,
        totalRefunded: parseFloat(result.totalRefunded),
        reason: result.reason,
        createdAt: result.createdAt,
        items: result.items.map(item => ({
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: parseFloat(item.unitPrice),
          subtotal: parseFloat(item.subtotal)
        }))
      }
    });

  } catch (error) {
    console.error('Error creando devolución:', error);
    res.status(500).json({
      success: false,
      message: 'Error al procesar devolución'
    });
  }
};
