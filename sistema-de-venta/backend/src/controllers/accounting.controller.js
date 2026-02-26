// ============================================
// CONTROLADOR DE CONTABILIDAD / REPORTES
// ============================================

import prisma from '../utils/prisma.js';

/**
 * GET /api/accounting/report
 * Generar reporte contable por período
 */
export const getReport = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { periodType, periodValue, startDate, endDate } = req.query;

    // Determinar rango de fechas según el tipo de período
    let dateStart, dateEnd;

    if (periodType === 'DAY') {
      // periodValue: "2026-01-29"
      dateStart = new Date(periodValue);
      dateEnd = new Date(periodValue);
      dateEnd.setHours(23, 59, 59, 999);
    } else if (periodType === 'MONTH') {
      // periodValue: "2026-01"
      const [year, month] = periodValue.split('-').map(Number);
      dateStart = new Date(year, month - 1, 1);
      dateEnd = new Date(year, month, 0, 23, 59, 59, 999);
    } else if (periodType === 'RANGE') {
      // startDate y endDate
      dateStart = new Date(startDate);
      dateEnd = new Date(endDate);
      dateEnd.setHours(23, 59, 59, 999);
    } else {
      return res.status(400).json({
        success: false,
        message: 'periodType inválido. Use: DAY, MONTH o RANGE'
      });
    }

    // Obtener ventas del período
    const sales = await prisma.sale.findMany({
      where: {
        businessId,
        createdAt: {
          gte: dateStart,
          lte: dateEnd
        }
      },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, category: true }
            }
          }
        },
        user: {
          select: { name: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    // Calcular totales
    const totalRevenue = sales.reduce((sum, sale) => sum + parseFloat(sale.total), 0);
    const salesCount = sales.length;
    const averageTicket = salesCount > 0 ? totalRevenue / salesCount : 0;

    // Agrupar por método de pago
    const paymentSummary = {};
    sales.forEach(sale => {
      const method = sale.paymentMethod;
      if (!paymentSummary[method]) {
        paymentSummary[method] = { count: 0, total: 0 };
      }
      paymentSummary[method].count += 1;
      paymentSummary[method].total += parseFloat(sale.total);
    });

    // Agrupar por día (para gráfico)
    const dailyData = {};
    sales.forEach(sale => {
      const dateKey = sale.createdAt.toISOString().split('T')[0];
      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { date: dateKey, count: 0, total: 0 };
      }
      dailyData[dateKey].count += 1;
      dailyData[dateKey].total += parseFloat(sale.total);
    });

    // Agrupar por categoría
    const categoryData = {};
    sales.forEach(sale => {
      sale.items.forEach(item => {
        const category = item.product.category || 'Sin categoría';
        if (!categoryData[category]) {
          categoryData[category] = { count: 0, total: 0 };
        }
        categoryData[category].count += item.quantity;
        categoryData[category].total += parseFloat(item.subtotal);
      });
    });

    // Obtener notas contables del período
    const notes = await prisma.accountingNote.findFirst({
      where: {
        businessId,
        periodType,
        periodValue: periodType === 'RANGE' ? `${startDate}_${endDate}` : periodValue
      }
    });

    res.json({
      success: true,
      data: {
        period: {
          type: periodType,
          value: periodValue,
          startDate: dateStart.toISOString(),
          endDate: dateEnd.toISOString()
        },
        summary: {
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          salesCount,
          averageTicket: Math.round(averageTicket * 100) / 100
        },
        paymentSummary,
        dailyData: Object.values(dailyData),
        categoryData,
        notes: notes?.notes || null,
        sales: sales.map(sale => ({
          id: sale.id,
          total: parseFloat(sale.total),
          paymentMethod: sale.paymentMethod,
          createdAt: sale.createdAt,
          seller: sale.user.name,
          items: sale.items.map(item => ({
            productName: item.product.name,
            quantity: item.quantity,
            price: parseFloat(item.unitPrice),
            total: parseFloat(item.subtotal)
          }))
        }))
      }
    });

  } catch (error) {
    console.error('Error generando reporte:', error);
    res.status(500).json({
      success: false,
      message: 'Error al generar reporte'
    });
  }
};

/**
 * POST /api/accounting/notes
 * Guardar notas contables - puede recibir un objeto con múltiples notas o una nota individual
 */
export const saveNotes = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const userId = req.user.id;
    const { periodType, periodValue, notes, startDate, endDate } = req.body;

    // Si recibimos un objeto 'notes' que es un objeto (múltiples notas)
    if (notes && typeof notes === 'object' && !periodType) {
      // Guardar múltiples notas
      const savedNotes = [];
      
      for (const [key, noteText] of Object.entries(notes)) {
        // Determinar el tipo de período desde la clave
        let pType = 'GENERAL';
        let pValue = key;

        if (key.startsWith('dia-')) {
          pType = 'DAY';
          pValue = key.replace('dia-', '');
        } else if (key.startsWith('mes-')) {
          pType = 'MONTH';
          pValue = key.replace('mes-', '');
        } else if (key.startsWith('rango-')) {
          pType = 'RANGE';
          pValue = key.replace('rango-', '');
        }

        // Buscar si existe
        const existing = await prisma.accountingNote.findFirst({
          where: { businessId, periodValue: key }
        });

        if (existing) {
          await prisma.accountingNote.update({
            where: { id: existing.id },
            data: { notes: noteText, userId }
          });
        } else if (noteText) {
          await prisma.accountingNote.create({
            data: {
              businessId,
              userId,
              periodType: pType,
              periodValue: key,
              notes: noteText
            }
          });
        }
        savedNotes.push(key);
      }

      return res.json({
        success: true,
        message: 'Notas guardadas correctamente',
        data: { savedKeys: savedNotes }
      });
    }

    // Lógica original para una sola nota
    if (!periodType || !notes) {
      return res.status(400).json({
        success: false,
        message: 'periodType y notes son requeridos'
      });
    }

    // Determinar periodValue para RANGE
    const finalPeriodValue = periodType === 'RANGE' 
      ? `${startDate}_${endDate}` 
      : periodValue;

    // Buscar nota existente
    const existingNote = await prisma.accountingNote.findFirst({
      where: {
        businessId,
        periodType,
        periodValue: finalPeriodValue
      }
    });

    let note;
    if (existingNote) {
      // Actualizar
      note = await prisma.accountingNote.update({
        where: { id: existingNote.id },
        data: {
          notes,
          userId
        }
      });
    } else {
      // Crear nueva
      note = await prisma.accountingNote.create({
        data: {
          businessId,
          userId,
          periodType,
          periodValue: finalPeriodValue,
          notes
        }
      });
    }

    res.json({
      success: true,
      message: existingNote ? 'Notas actualizadas' : 'Notas guardadas',
      data: note
    });

  } catch (error) {
    console.error('Error guardando notas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al guardar notas'
    });
  }
};

/**
 * GET /api/accounting/notes
 * Obtener notas contables - si no hay parámetros, retorna todas las notas del negocio
 */
export const getNotes = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { periodType, periodValue, startDate, endDate } = req.query;

    // Si no hay parámetros, retornar todas las notas del negocio como objeto
    if (!periodType) {
      const allNotes = await prisma.accountingNote.findMany({
        where: { businessId },
        orderBy: { updatedAt: 'desc' }
      });

      // Convertir a objeto clave-valor
      const notesObject = {};
      allNotes.forEach(note => {
        const key = note.periodValue || `${note.periodType}-${note.id}`;
        notesObject[key] = note.notes;
      });

      return res.json({
        success: true,
        data: notesObject
      });
    }

    const finalPeriodValue = periodType === 'RANGE' 
      ? `${startDate}_${endDate}` 
      : periodValue;

    const note = await prisma.accountingNote.findFirst({
      where: {
        businessId,
        periodType,
        periodValue: finalPeriodValue
      },
      include: {
        user: {
          select: { name: true }
        }
      }
    });

    res.json({
      success: true,
      data: note ? {
        notes: note.notes,
        updatedAt: note.updatedAt,
        author: note.user.name
      } : null
    });

  } catch (error) {
    console.error('Error obteniendo notas:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener notas'
    });
  }
};

/**
 * GET /api/accounting/export
 * Exportar datos para PDF (frontend genera el PDF)
 */
export const exportData = async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const { periodType, periodValue, startDate, endDate } = req.query;

    // Reutilizar lógica de getReport
    let dateStart, dateEnd;

    if (periodType === 'DAY') {
      dateStart = new Date(periodValue);
      dateEnd = new Date(periodValue);
      dateEnd.setHours(23, 59, 59, 999);
    } else if (periodType === 'MONTH') {
      const [year, month] = periodValue.split('-').map(Number);
      dateStart = new Date(year, month - 1, 1);
      dateEnd = new Date(year, month, 0, 23, 59, 59, 999);
    } else if (periodType === 'RANGE') {
      dateStart = new Date(startDate);
      dateEnd = new Date(endDate);
      dateEnd.setHours(23, 59, 59, 999);
    }

    // Obtener datos del negocio
    const business = await prisma.business.findUnique({
      where: { id: businessId }
    });

    // Obtener ventas
    const sales = await prisma.sale.findMany({
      where: {
        businessId,
        createdAt: {
          gte: dateStart,
          lte: dateEnd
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
      },
      orderBy: { createdAt: 'asc' }
    });

    // Calcular resúmenes
    const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.total), 0);
    
    const paymentSummary = {};
    sales.forEach(sale => {
      const method = sale.paymentMethod;
      if (!paymentSummary[method]) {
        paymentSummary[method] = { count: 0, total: 0 };
      }
      paymentSummary[method].count += 1;
      paymentSummary[method].total += parseFloat(sale.total);
    });

    // Notas
    const finalPeriodValue = periodType === 'RANGE' 
      ? `${startDate}_${endDate}` 
      : periodValue;

    const notes = await prisma.accountingNote.findFirst({
      where: {
        businessId,
        periodType,
        periodValue: finalPeriodValue
      }
    });

    res.json({
      success: true,
      data: {
        business: {
          name: business.name,
          phone: business.phone,
          address: business.address
        },
        period: {
          type: periodType,
          value: periodValue,
          startDate: dateStart.toISOString(),
          endDate: dateEnd.toISOString()
        },
        summary: {
          totalRevenue,
          salesCount: sales.length,
          averageTicket: sales.length > 0 ? totalRevenue / sales.length : 0
        },
        paymentSummary,
        notes: notes?.notes || '',
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error exportando datos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al exportar datos'
    });
  }
};
