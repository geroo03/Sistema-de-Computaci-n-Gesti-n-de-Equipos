// ============================================
// CONTROLADOR DE DASHBOARD / ESTADÍSTICAS
// ============================================

import prisma from '../utils/prisma.js';

/**
 * GET /api/dashboard/stats
 * Obtener estadísticas generales del negocio
 */
export const getStats = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    // Fechas para filtros
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Ejecutar todas las consultas en paralelo
    const [
      totalSalesCount,
      totalRevenue,
      todaySales,
      monthSales,
      productCount,
      lowStockCount,
      topProductData
    ] = await Promise.all([
      // Total de ventas
      prisma.sale.count({ where: { businessId } }),
      
      // Ingresos totales
      prisma.sale.aggregate({
        where: { businessId },
        _sum: { total: true }
      }),
      
      // Ventas de hoy
      prisma.sale.aggregate({
        where: {
          businessId,
          createdAt: { gte: startOfToday }
        },
        _count: true,
        _sum: { total: true }
      }),
      
      // Ventas del mes
      prisma.sale.aggregate({
        where: {
          businessId,
          createdAt: { gte: startOfMonth }
        },
        _count: true,
        _sum: { total: true }
      }),
      
      // Total de productos
      prisma.product.count({ where: { businessId } }),
      
      // Productos con stock bajo (< 5)
      prisma.product.count({
        where: {
          businessId,
          stock: { lt: 5 }
        }
      }),

      // Producto más vendido
      prisma.saleItem.groupBy({
        by: ['productId'],
        where: {
          sale: { businessId }
        },
        _sum: {
          quantity: true,
          subtotal: true
        },
        orderBy: {
          _sum: {
            quantity: 'desc'
          }
        },
        take: 10
      })
    ]);

    // Obtener nombres de productos más vendidos
    let topProduct = 'N/A';
    let productSales = {};
    
    if (topProductData.length > 0) {
      const productIds = topProductData.map(p => p.productId);
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true }
      });
      
      const productMap = new Map(products.map(p => [p.id, p.name]));
      topProduct = productMap.get(topProductData[0].productId) || 'N/A';
      
      // Construir productSales para gráficos
      topProductData.forEach(item => {
        productSales[item.productId] = {
          name: productMap.get(item.productId) || 'Desconocido',
          quantity: item._sum.quantity,
          revenue: parseFloat(item._sum.subtotal || 0)
        };
      });
    }

    // Calcular ticket promedio
    const avgTicket = totalSalesCount > 0
      ? parseFloat(totalRevenue._sum.total || 0) / totalSalesCount
      : 0;

    res.json({
      success: true,
      data: {
        totalSales: totalSalesCount,
        totalRevenue: parseFloat(totalRevenue._sum.total || 0),
        averageTicket: Math.round(avgTicket * 100) / 100,
        todaySales: todaySales._count,
        todayRevenue: parseFloat(todaySales._sum.total || 0),
        monthSales: monthSales._count,
        monthRevenue: parseFloat(monthSales._sum.total || 0),
        productCount,
        lowStockCount,
        topProduct,
        productSales
      }
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas'
    });
  }
};

/**
 * GET /api/dashboard/chart-data
 * Obtener datos para gráficos
 */
export const getChartData = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { period = 'week' } = req.query; // week, month, year

    let startDate;
    const now = new Date();

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Obtener ventas del período
    const sales = await prisma.sale.findMany({
      where: {
        businessId,
        createdAt: { gte: startDate }
      },
      select: {
        total: true,
        createdAt: true,
        paymentMethod: true
      },
      orderBy: { createdAt: 'asc' }
    });

    // Agrupar por día
    const dailyData = {};
    sales.forEach(sale => {
      const dateKey = sale.createdAt.toISOString().split('T')[0];
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { date: dateKey, total: 0, count: 0 };
      }
      dailyData[dateKey].total += parseFloat(sale.total);
      dailyData[dateKey].count += 1;
    });

    // Agrupar por método de pago
    const paymentData = {};
    sales.forEach(sale => {
      const method = sale.paymentMethod;
      if (!paymentData[method]) {
        paymentData[method] = { method, total: 0, count: 0 };
      }
      paymentData[method].total += parseFloat(sale.total);
      paymentData[method].count += 1;
    });

    res.json({
      success: true,
      data: {
        dailySales: Object.values(dailyData),
        paymentMethods: Object.values(paymentData)
      }
    });

  } catch (error) {
    console.error('Error obteniendo datos de gráficos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener datos de gráficos'
    });
  }
};

/**
 * GET /api/dashboard/top-products
 * Obtener productos más vendidos
 */
export const getTopProducts = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { limit = 5 } = req.query;

    // Obtener productos más vendidos
    const topProducts = await prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        sale: { businessId }
      },
      _sum: {
        quantity: true,
        subtotal: true
      },
      orderBy: {
        _sum: {
          quantity: 'desc'
        }
      },
      take: parseInt(limit)
    });

    // Obtener nombres de productos
    const productIds = topProducts.map(p => p.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, category: true }
    });

    const productMap = new Map(products.map(p => [p.id, p]));

    const result = topProducts.map(item => ({
      productId: item.productId,
      name: productMap.get(item.productId)?.name || 'Desconocido',
      category: productMap.get(item.productId)?.category,
      quantitySold: item._sum.quantity,
      revenue: parseFloat(item._sum.subtotal)
    }));

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error obteniendo top productos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener top productos'
    });
  }
};

/**
 * GET /api/dashboard/recent-sales
 * Obtener últimas ventas
 */
export const getRecentSales = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { limit = 10 } = req.query;

    const sales = await prisma.sale.findMany({
      where: { businessId },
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
      take: parseInt(limit)
    });

    const formattedSales = sales.map(sale => ({
      id: sale.id,
      total: parseFloat(sale.total),
      paymentMethod: sale.paymentMethod,
      createdAt: sale.createdAt,
      seller: sale.user.name,
      itemCount: sale.items.length,
      items: sale.items.map(item => ({
        name: item.product.name,
        quantity: item.quantity
      }))
    }));

    res.json({
      success: true,
      data: formattedSales
    });

  } catch (error) {
    console.error('Error obteniendo ventas recientes:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener ventas recientes'
    });
  }
};
