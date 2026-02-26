import { jsPDF } from 'jspdf';
import { formatCurrency, formatDateTime } from './formatters';

export const generateSalePDF = (sale, businessName = 'Mi Negocio') => {
  try {
    const doc = new jsPDF();
    
    const marginLeft = 20;
    const marginRight = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 20;
    
    // Encabezado
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(businessName, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text('COMPROBANTE DE VENTA', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;
    
    doc.setLineWidth(0.5);
    doc.line(marginLeft, yPosition, pageWidth - marginRight, yPosition);
    yPosition += 10;
    
    // Información de la venta
    const saleDate = sale.date || sale.createdAt;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Fecha:', marginLeft, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(saleDate ? formatDateTime(saleDate) : 'Sin fecha', marginLeft + 35, yPosition);
    yPosition += 7;
    
    // Código de venta (usar saleCode si existe)
    doc.setFont('helvetica', 'bold');
    doc.text('Nº Venta:', marginLeft, yPosition);
    doc.setFont('helvetica', 'normal');
    const saleCode = sale.saleCode || `#${sale.id?.substring(0, 8) || 'N/A'}`;
    doc.text(saleCode, marginLeft + 35, yPosition);
    yPosition += 7;
    
    // Nombre del cliente (si existe)
    if (sale.customerName) {
      doc.setFont('helvetica', 'bold');
      doc.text('Cliente:', marginLeft, yPosition);
      doc.setFont('helvetica', 'normal');
      doc.text(sale.customerName, marginLeft + 35, yPosition);
      yPosition += 7;
    }
    
    // Método de pago
    const paymentMethods = {
      'efectivo': 'Efectivo',
      'tarjeta_debito': 'Tarjeta de Débito',
      'tarjeta_credito': 'Tarjeta de Crédito',
      'transferencia': 'Transferencia',
      'CASH': 'Efectivo',
      'DEBIT_CARD': 'Tarjeta de Débito',
      'CREDIT_CARD': 'Tarjeta de Crédito',
      'BANK_TRANSFER': 'Transferencia',
    };
    const paymentLabel = paymentMethods[sale.paymentMethod] || 'Efectivo';
    
    doc.setFont('helvetica', 'bold');
    doc.text('Método de Pago:', marginLeft, yPosition);
    doc.setFont('helvetica', 'normal');
    doc.text(paymentLabel, marginLeft + 35, yPosition);
    yPosition += 15;
    
    // Tabla de productos - Encabezado
    doc.setFillColor(41, 128, 185);
    doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Producto', marginLeft + 3, yPosition + 5.5);
    doc.text('Cant.', marginLeft + 95, yPosition + 5.5);
    doc.text('Precio', marginLeft + 115, yPosition + 5.5);
    doc.text('Total', marginLeft + 145, yPosition + 5.5);
    yPosition += 8;
    
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    
    // Items de la venta
    sale.items.forEach((item, index) => {
      if (index % 2 === 0) {
        doc.setFillColor(245, 245, 245);
        doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 7, 'F');
      }
      
      const productName = item.productName.length > 35 
        ? item.productName.substring(0, 35) + '...'
        : item.productName;
      
      doc.text(productName, marginLeft + 3, yPosition + 5);
      doc.text(item.quantity.toString(), marginLeft + 100, yPosition + 5);
      doc.text(formatCurrency(item.price), marginLeft + 115, yPosition + 5);
      doc.text(formatCurrency(item.total), marginLeft + 145, yPosition + 5);
      
      yPosition += 7;
    });
    
    yPosition += 5;
    
    // Línea antes del total
    doc.setLineWidth(0.5);
    doc.line(marginLeft + 100, yPosition, pageWidth - marginRight, yPosition);
    yPosition += 10;
    
    // Total destacado
    doc.setFillColor(41, 128, 185);
    doc.rect(marginLeft + 100, yPosition - 5, pageWidth - marginLeft - marginRight - 100, 12, 'F');
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL:', marginLeft + 105, yPosition + 3);
    doc.text(formatCurrency(sale.total), marginLeft + 145, yPosition + 3);
    
    yPosition += 20;
    
    // Notas (si existen)
    doc.setTextColor(0, 0, 0);
    if (sale.notes) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'italic');
      doc.text('Notas: ' + sale.notes, marginLeft, yPosition);
      yPosition += 10;
    }
    
    // Pie de página
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(128, 128, 128);
    
    const footerText = 'Generado con VentaFácil - Sistema de Ventas';
    doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });
    
    // Nombre del archivo con código de venta
    const fileCode = sale.saleCode || sale.id?.substring(0, 8) || Date.now();
    const fileName = `comprobante-${fileCode}-${Date.now()}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error al generar PDF:', error);
    return false;
  }
};

/**
 * Generar PDF de reporte mensual de ventas
 * @param {Array} sales - Array de ventas del mes
 * @param {Object} stats - Estadísticas del mes
 * @param {string} businessName - Nombre del negocio
 */
export const generateMonthlySalesReport = (sales, stats, businessName = 'Mi Negocio') => {
  try {
    // Validar datos de entrada
    if (!sales || !Array.isArray(sales)) {
      console.error('Error: sales debe ser un array');
      return false;
    }

    const doc = new jsPDF();
    
    const marginLeft = 20;
    const marginRight = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 20;
    
    // Encabezado
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(businessName || 'Mi Negocio', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'normal');
    doc.text('REPORTE DE VENTAS DEL MES', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;
    
    // Fecha del reporte
    doc.setFontSize(10);
    const now = new Date();
    const monthName = now.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
    doc.text(`Período: ${monthName}`, pageWidth / 2, yPosition, { align: 'center' });
    doc.text(`Generado: ${formatDateTime(now)}`, pageWidth / 2, yPosition + 5, { align: 'center' });
    yPosition += 15;
    
    doc.setLineWidth(0.5);
    doc.line(marginLeft, yPosition, pageWidth - marginRight, yPosition);
    yPosition += 10;
    
    // Resumen de estadísticas
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('RESUMEN DEL MES', marginLeft, yPosition);
    yPosition += 10;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    // Calcular estadísticas del array de ventas si stats no tiene los datos
    const totalVentas = sales.length;
    const totalIngresos = sales.reduce((sum, sale) => sum + (parseFloat(sale.total) || 0), 0);
    const promedio = totalVentas > 0 ? totalIngresos / totalVentas : 0;
    
    // Cuadro de estadísticas (usar valores calculados como fallback)
    const statsData = [
      ['Total de Ventas:', `${stats?.monthSales || totalVentas} ventas`],
      ['Ingresos Totales:', formatCurrency(stats?.monthRevenue || totalIngresos)],
      ['Promedio por Venta:', formatCurrency(promedio)],
      ['Producto Más Vendido:', stats?.topProduct || 'N/A'],
    ];
    
    statsData.forEach(([label, value]) => {
      doc.setFont('helvetica', 'bold');
      doc.text(label, marginLeft + 5, yPosition);
      doc.setFont('helvetica', 'normal');
      doc.text(String(value || 'N/A'), marginLeft + 80, yPosition);
      yPosition += 7;
    });
    
    yPosition += 5;
    
    // Detalle de ventas
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('DETALLE DE VENTAS', marginLeft, yPosition);
    yPosition += 10;
    
    // Tabla de ventas
    doc.setFontSize(9);
    doc.setFillColor(41, 128, 185);
    doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text('Fecha', marginLeft + 2, yPosition + 5);
    doc.text('Productos', marginLeft + 35, yPosition + 5);
    doc.text('Pago', pageWidth - marginRight - 55, yPosition + 5);
    doc.text('Total', pageWidth - marginRight - 5, yPosition + 5, { align: 'right' });
    yPosition += 8;
    
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    
    // Listar ventas
    sales.forEach((sale, index) => {
      // Preparar lista de productos
      const productNames = (sale.items || []).map(item => {
        const qty = item.quantity > 1 ? ` (x${item.quantity})` : '';
        return `${item.productName || 'Producto'}${qty}`;
      }).join(', ');
      
      // Calcular ancho disponible para productos
      const maxProductWidth = 70; // Ancho máximo para la columna de productos
      
      // Dividir texto en líneas si es necesario
      const textLines = doc.splitTextToSize(productNames, maxProductWidth);
      const numLines = textLines.length;
      
      // Altura de cada fila basada en el número de líneas
      const lineHeight = 5;
      const rowHeight = Math.max(8, numLines * lineHeight + 3);
      
      // Verificar si necesitamos nueva página
      if (yPosition + rowHeight > pageHeight - 30) {
        doc.addPage();
        yPosition = 20;
        
        // Repetir encabezado de tabla
        doc.setFillColor(41, 128, 185);
        doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text('Fecha', marginLeft + 2, yPosition + 5);
        doc.text('Productos', marginLeft + 35, yPosition + 5);
        doc.text('Pago', pageWidth - marginRight - 55, yPosition + 5);
        doc.text('Total', pageWidth - marginRight - 5, yPosition + 5, { align: 'right' });
        yPosition += 8;
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'normal');
      }
      
      // Fondo alternado
      if (index % 2 === 0) {
        doc.setFillColor(245, 245, 245);
        doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, rowHeight, 'F');
      }
      
      // Fecha
      const saleDate = new Date(sale.date || sale.createdAt);
      const dateStr = saleDate.toLocaleDateString('es-AR', { 
        day: '2-digit', 
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      doc.setFontSize(8);
      doc.text(dateStr, marginLeft + 2, yPosition + 5);
      
      // Productos (con wrap)
      doc.setFontSize(8);
      textLines.forEach((line, lineIndex) => {
        doc.text(line, marginLeft + 35, yPosition + 5 + (lineIndex * lineHeight));
      });
      
      // Método de pago
      const paymentMethods = {
        'efectivo': 'Efectivo',
        'tarjeta_debito': 'T. Débito',
        'tarjeta_credito': 'T. Crédito',
        'transferencia': 'Transfer.',
        'CASH': 'Efectivo',
        'DEBIT_CARD': 'T. Débito',
        'CREDIT_CARD': 'T. Crédito',
        'BANK_TRANSFER': 'Transfer.',
      };
      const paymentLabel = paymentMethods[sale.paymentMethod] || 'Efectivo';
      doc.text(paymentLabel, pageWidth - marginRight - 55, yPosition + 5);
      
      // Total
      doc.text(formatCurrency(sale.total), pageWidth - marginRight - 5, yPosition + 5, { align: 'right' });
      
      yPosition += rowHeight;
    });
    
    // Total general
    yPosition += 5;
    doc.setLineWidth(0.5);
    doc.line(pageWidth - 90, yPosition, pageWidth - marginRight, yPosition);
    yPosition += 8;
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL DEL MES:', pageWidth - 90, yPosition);
    doc.text(formatCurrency(stats.monthRevenue), pageWidth - marginRight - 30, yPosition);
    
    // Pie de página
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(128, 128, 128);
    const footerText = 'Generado con VentaFácil - Sistema de Ventas Local';
    doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });
    
    // Guardar PDF
    const fileName = `reporte-ventas-${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error al generar reporte PDF:', error);
    return false;
  }
};

/**
 * GENERADOR DE REPORTE CONTABLE
 * 
 * Crea un PDF profesional con información contable completa para un período específico.
 * Incluye: estadísticas generales, resumen por medio de pago, y notas contables.
 * 
 * @param {Object} reportData - Datos del reporte contable
 * @param {string} reportData.period - Descripción del período (ej: "Mes: enero 2026")
 * @param {number} reportData.totalRevenue - Total de ingresos del período
 * @param {number} reportData.salesCount - Cantidad de ventas realizadas
 * @param {number} reportData.averageTicket - Ticket promedio
 * @param {Object} reportData.paymentSummary - Resumen por método de pago
 * @param {string} reportData.notes - Notas contables del período
 * @param {string} businessName - Nombre del negocio
 */
export const generateAccountingReport = (reportData, businessName = 'Mi Negocio') => {
  try {
    const doc = new jsPDF();
    
    const marginLeft = 20;
    const marginRight = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 20;

    // ========================================
    // ENCABEZADO DEL REPORTE
    // ========================================
    
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(41, 128, 185); // Azul
    doc.text(businessName, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('REPORTE CONTABLE', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 8;
    
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(reportData.period, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 5;
    
    const now = new Date();
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generado: ${formatDateTime(now)}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 12;
    
    // Línea separadora
    doc.setDrawColor(41, 128, 185);
    doc.setLineWidth(0.8);
    doc.line(marginLeft, yPosition, pageWidth - marginRight, yPosition);
    yPosition += 15;

    // ========================================
    // DISCLAIMER LEGAL
    // ========================================
    
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9); // Naranja oscuro
    doc.setFont('helvetica', 'italic');
    const disclaimerText = 'IMPORTANTE: Este reporte es solo informativo y no reemplaza sistemas contables oficiales. ' +
                          'Consulte siempre con un contador profesional matriculado.';
    const disclaimerLines = doc.splitTextToSize(disclaimerText, pageWidth - marginLeft - marginRight - 10);
    
    doc.setFillColor(254, 243, 199); // Amarillo claro
    doc.rect(marginLeft, yPosition - 5, pageWidth - marginLeft - marginRight, 12, 'F');
    doc.text(disclaimerLines, marginLeft + 5, yPosition);
    yPosition += 18;

    // ========================================
    // RESUMEN EJECUTIVO
    // ========================================
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('RESUMEN EJECUTIVO', marginLeft, yPosition);
    yPosition += 10;
    
    // Cuadro con estadísticas principales
    const boxHeight = 45;
    doc.setFillColor(245, 247, 250);
    doc.setDrawColor(200, 200, 200);
    doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, boxHeight, 'FD');
    
    yPosition += 10;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const stats = [
      { label: 'Total Vendido:', value: formatCurrency(reportData.totalRevenue), color: [34, 197, 94] },
      { label: 'Cantidad de Ventas:', value: reportData.salesCount.toString(), color: [59, 130, 246] },
      { label: 'Ticket Promedio:', value: formatCurrency(reportData.averageTicket), color: [168, 85, 247] },
    ];
    
    stats.forEach((stat, index) => {
      const statY = yPosition + (index * 10);
      
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(70, 70, 70);
      doc.text(stat.label, marginLeft + 10, statY);
      
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(stat.color[0], stat.color[1], stat.color[2]);
      doc.text(stat.value, marginLeft + 80, statY);
    });
    
    yPosition += 50;

    // ========================================
    // RESUMEN POR MEDIO DE PAGO
    // ========================================
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('RESUMEN POR MEDIO DE PAGO', marginLeft, yPosition);
    yPosition += 10;
    
    // Encabezado de tabla
    doc.setFillColor(41, 128, 185);
    doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 10, 'F');
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('Método de Pago', marginLeft + 5, yPosition + 7);
    doc.text('Cantidad', pageWidth - 100, yPosition + 7);
    doc.text('Total', pageWidth - 60, yPosition + 7);
    doc.text('% Total', pageWidth - marginRight - 5, yPosition + 7, { align: 'right' });
    yPosition += 10;
    
    // Datos de la tabla
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    
    // Mapeo de métodos de pago sin emojis para PDF
    const paymentLabels = {
      'efectivo': 'Efectivo',
      'tarjeta_debito': 'Tarjeta de Debito',
      'tarjeta_credito': 'Tarjeta de Credito',
      'transferencia': 'Transferencia',
    };
    
    let rowIndex = 0;
    Object.entries(reportData.paymentSummary).forEach(([key, data]) => {
      // Fondo alternado
      if (rowIndex % 2 === 0) {
        doc.setFillColor(250, 250, 250);
        doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 8, 'F');
      }
      
      const percentage = reportData.totalRevenue > 0 
        ? ((data.total / reportData.totalRevenue) * 100).toFixed(1) 
        : '0.0';
      
      // Usar etiqueta sin emoji
      const cleanLabel = paymentLabels[key] || data.label.replace(/[^\w\s]/gi, '').trim();
      
      doc.text(cleanLabel, marginLeft + 5, yPosition + 6);
      doc.text(data.count.toString(), pageWidth - 100, yPosition + 6);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(34, 197, 94); // Verde
      doc.text(formatCurrency(data.total), pageWidth - 60, yPosition + 6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(`${percentage}%`, pageWidth - marginRight - 5, yPosition + 6, { align: 'right' });
      
      yPosition += 8;
      rowIndex++;
    });
    
    // Fila de totales
    doc.setFillColor(240, 240, 240);
    doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, 10, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('TOTAL', marginLeft + 5, yPosition + 7);
    doc.text(reportData.salesCount.toString(), pageWidth - 100, yPosition + 7);
    doc.setTextColor(34, 197, 94);
    doc.text(formatCurrency(reportData.totalRevenue), pageWidth - 60, yPosition + 7);
    doc.setTextColor(0, 0, 0);
    doc.text('100%', pageWidth - marginRight - 5, yPosition + 7, { align: 'right' });
    yPosition += 15;

    // ========================================
    // NOTAS CONTABLES
    // ========================================
    
    // Verificar si necesitamos nueva página
    if (yPosition > pageHeight - 80) {
      doc.addPage();
      yPosition = 20;
    }
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('NOTAS CONTABLES', marginLeft, yPosition);
    yPosition += 10;
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    
    const notesText = reportData.notes || 'Sin notas registradas para este período.';
    const notesLines = doc.splitTextToSize(notesText, pageWidth - marginLeft - marginRight - 10);
    
    // Cuadro para las notas
    const notesHeight = (notesLines.length * 5) + 10;
    doc.setFillColor(255, 255, 240); // Amarillo muy claro
    doc.setDrawColor(200, 200, 200);
    doc.rect(marginLeft, yPosition, pageWidth - marginLeft - marginRight, notesHeight, 'FD');
    
    yPosition += 7;
    doc.text(notesLines, marginLeft + 5, yPosition);
    yPosition += notesHeight + 10;

    // ========================================
    // PIE DE PÁGINA
    // ========================================
    
    doc.setDrawColor(200, 200, 200);
    doc.line(marginLeft, pageHeight - 25, pageWidth - marginRight, pageHeight - 25);
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(128, 128, 128);
    doc.text('Generado con VentaFácil - Sistema de Ventas Local', pageWidth / 2, pageHeight - 18, { align: 'center' });
    doc.text('Este documento es de carácter informativo', pageWidth / 2, pageHeight - 13, { align: 'center' });
    
    // Guardar PDF
    const periodSlug = reportData.period.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    const fileName = `reporte-contable-${periodSlug}-${Date.now()}.pdf`;
    doc.save(fileName);
    
    return true;
  } catch (error) {
    console.error('Error al generar reporte contable:', error);
    alert('❌ Error al generar el reporte PDF. Por favor, intentá nuevamente.');
    return false;
  }
};

export default {
  generateSalePDF,
  generateMonthlySalesReport,
  generateAccountingReport,
};

