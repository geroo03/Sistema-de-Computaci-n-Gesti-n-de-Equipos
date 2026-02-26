import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Layout from '../components/Layout';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import { 
  Calculator, 
  TrendingUp, 
  Receipt, 
  FileDown, 
  ArrowLeft,
  AlertCircle,
  Calendar,
  DollarSign,
  CreditCard,
  Loader2
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';
import { generateAccountingReport } from '../utils/pdfGenerator';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { accountingService } from '../services/api';

/**
 * MÓDULO CONTADOR - Vista Contable de Solo Lectura
 * 
 * Este componente representa el módulo contable de VentaFácil.
 * Es una vista de SOLO LECTURA diseñada para que un contador pueda:
 * - Ver información financiera clara y organizada
 * - Filtrar ventas por diferentes períodos
 * - Analizar medios de pago utilizados
 * - Descargar reportes contables en PDF
 * - Agregar notas contables para cada período
 * 
 * IMPORTANTE: Este módulo es solo informativo y no reemplaza 
 * sistemas contables profesionales certificados.
 */
const Contador = () => {
  const { sales, settings } = useApp();
  const navigate = useNavigate();

  // ========================================
  // ESTADO DEL COMPONENTE
  // ========================================
  
  // Filtros de fecha
  const [filterType, setFilterType] = useState('mes'); // 'dia', 'mes', 'rango'
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  // Notas contables
  const [notes, setNotes] = useState('');
  const [savedNotes, setSavedNotes] = useState({});
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  // ========================================
  // CARGA INICIAL DE NOTAS
  // ========================================
  
  useEffect(() => {
    // Cargar notas guardadas desde API
    const loadNotes = async () => {
      try {
        const storedNotes = await accountingService.getNotes();
        setSavedNotes(storedNotes);
        
        // Cargar nota del período actual si existe
        const currentPeriodKey = getPeriodKey();
        if (storedNotes[currentPeriodKey]) {
          setNotes(storedNotes[currentPeriodKey]);
        } else {
          setNotes('');
        }
      } catch (error) {
        console.error('Error cargando notas:', error);
      }
    };
    loadNotes();
  }, [filterType, selectedDate, selectedMonth, dateFrom, dateTo]);

  // ========================================
  // FUNCIONES AUXILIARES
  // ========================================

  /**
   * Genera una clave única para identificar el período actual
   * Esto permite guardar notas diferentes para cada período
   */
  const getPeriodKey = () => {
    if (filterType === 'dia') return `dia-${selectedDate}`;
    if (filterType === 'mes') return `mes-${selectedMonth}`;
    if (filterType === 'rango') return `rango-${dateFrom}-${dateTo}`;
    return 'general';
  };

  /**
   * Obtiene el texto descriptivo del período actual
   * Para mostrar en el dashboard y en el PDF
   */
  const getPeriodLabel = () => {
    if (filterType === 'dia') {
      return `Día: ${new Date(selectedDate).toLocaleDateString('es-AR', { 
        day: '2-digit', 
        month: 'long', 
        year: 'numeric' 
      })}`;
    }
    if (filterType === 'mes') {
      return `Mes: ${new Date(selectedMonth + '-01').toLocaleDateString('es-AR', { 
        month: 'long', 
        year: 'numeric' 
      })}`;
    }
    if (filterType === 'rango' && dateFrom && dateTo) {
      return `Período: ${formatDate(dateFrom)} - ${formatDate(dateTo)}`;
    }
    return 'Todas las ventas';
  };

  /**
   * Filtra las ventas según el tipo de filtro seleccionado
   * Retorna un array con las ventas que cumplen el criterio
   */
  const getFilteredSales = () => {
    return sales.filter(sale => {
      const saleDate = new Date(sale.date);
      
      if (filterType === 'dia') {
        const filterDate = new Date(selectedDate);
        return saleDate.toDateString() === filterDate.toDateString();
      }
      
      if (filterType === 'mes') {
        const saleMonth = saleDate.toISOString().slice(0, 7);
        return saleMonth === selectedMonth;
      }
      
      if (filterType === 'rango' && dateFrom && dateTo) {
        const from = new Date(dateFrom);
        const to = new Date(dateTo);
        to.setHours(23, 59, 59); // Incluir todo el día final
        return saleDate >= from && saleDate <= to;
      }
      
      return true;
    });
  };

  // ========================================
  // CÁLCULOS ESTADÍSTICOS
  // ========================================

  const filteredSales = getFilteredSales();
  
  /**
   * Calcula el total de ingresos del período filtrado
   */
  const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
  
  /**
   * Cuenta la cantidad de ventas realizadas
   */
  const salesCount = filteredSales.length;
  
  /**
   * Calcula el ticket promedio (valor medio por venta)
   */
  const averageTicket = salesCount > 0 ? totalRevenue / salesCount : 0;

  /**
   * Agrupa y suma las ventas por método de pago
   * Retorna un objeto con el detalle de cada medio de pago
   */
  const getPaymentMethodSummary = () => {
    const summary = {
      efectivo: { label: '💵 Efectivo', count: 0, total: 0 },
      tarjeta_debito: { label: '💳 Tarjeta de Débito', count: 0, total: 0 },
      tarjeta_credito: { label: '💳 Tarjeta de Crédito', count: 0, total: 0 },
      transferencia: { label: '🏦 Transferencia', count: 0, total: 0 },
    };

    filteredSales.forEach(sale => {
      const method = sale.paymentMethod || 'efectivo';
      if (summary[method]) {
        summary[method].count++;
        summary[method].total += sale.total;
      }
    });

    return summary;
  };

  /**
   * Prepara los datos para el gráfico de barras
   * Agrupa las ventas por día y calcula totales
   */
  const getChartData = () => {
    const salesByDay = {};
    
    filteredSales.forEach(sale => {
      const day = new Date(sale.date).toLocaleDateString('es-AR', { 
        day: '2-digit', 
        month: '2-digit' 
      });
      
      if (!salesByDay[day]) {
        salesByDay[day] = 0;
      }
      salesByDay[day] += sale.total;
    });

    return Object.entries(salesByDay).map(([day, total]) => ({
      dia: day,
      ventas: total,
    })).slice(-10); // Últimos 10 días
  };

  const paymentSummary = getPaymentMethodSummary();
  const chartData = getChartData();

  // ========================================
  // MANEJADORES DE EVENTOS
  // ========================================

  /**
   * Guarda las notas contables en la base de datos
   * Las notas se asocian al período actual
   */
  const handleSaveNotes = async () => {
    const periodKey = getPeriodKey();
    const updatedNotes = {
      ...savedNotes,
      [periodKey]: notes,
    };
    
    setIsSavingNotes(true);
    try {
      await accountingService.saveNotes(updatedNotes);
      setSavedNotes(updatedNotes);
      alert('✅ Notas guardadas correctamente');
    } catch (error) {
      alert('❌ Error al guardar notas: ' + error.message);
    } finally {
      setIsSavingNotes(false);
    }
  };

  /**
   * Genera y descarga el reporte contable en PDF
   */
  const handleDownloadReport = () => {
    const reportData = {
      period: getPeriodLabel(),
      totalRevenue,
      salesCount,
      averageTicket,
      paymentSummary,
      notes: notes || 'Sin notas registradas',
      filterType,
      selectedDate,
      selectedMonth,
      dateFrom,
      dateTo,
    };

    generateAccountingReport(reportData, settings.businessName);
  };

  // ========================================
  // OPCIONES PARA LOS SELECTORES
  // ========================================

  const filterOptions = [
    { value: 'dia', label: 'Por Día' },
    { value: 'mes', label: 'Por Mes' },
    { value: 'rango', label: 'Rango Personalizado' },
  ];

  // ========================================
  // RENDERIZADO DEL COMPONENTE
  // ========================================

  return (
    <Layout>
      {/* Encabezado del Módulo */}
      <div className="mb-6 md:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Calculator className="text-blue-600 flex-shrink-0" size={28} />
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Módulo Contador</h1>
              <p className="text-sm sm:text-base text-gray-600">Vista de solo lectura</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            icon={ArrowLeft} 
            onClick={() => navigate('/dashboard')}
            className="w-full sm:w-auto"
            size="sm"
          >
            Volver
          </Button>
        </div>

        {/* Disclaimer Legal */}
        <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4 flex items-start gap-2 sm:gap-3">
          <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5 sm:mt-1" size={18} />
          <div>
            <p className="text-xs sm:text-sm text-yellow-800">
              <strong>Importante:</strong> Este módulo es solo informativo y no reemplaza 
              sistemas contables oficiales. Consulte siempre con un contador profesional 
              matriculado para cuestiones fiscales y legales.
            </p>
          </div>
        </div>
      </div>

      {/* Filtros de Período */}
      <Card className="mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4 flex items-center gap-2">
          <Calendar size={20} className="flex-shrink-0" />
          <span>Filtros de Período</span>
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
              Tipo de Filtro
            </label>
            <Select
              name="filterType"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              options={filterOptions}
            />
          </div>

          {filterType === 'dia' && (
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Seleccionar Día
              </label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
          )}

          {filterType === 'mes' && (
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                Seleccionar Mes
              </label>
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>
          )}

          {filterType === 'rango' && (
            <>
              <div className="sm:col-span-1">
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                  Desde
                </label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">
                  Hasta
                </label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs sm:text-sm font-medium text-blue-800 break-words">
            📊 Período: <strong className="block sm:inline mt-1 sm:mt-0">{getPeriodLabel()}</strong>
          </p>
        </div>
      </Card>

      {/* Tarjetas de Resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
        {/* Total Vendido */}
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-green-700 mb-1">Total Vendido</p>
              <h3 className="text-2xl sm:text-3xl font-bold text-green-800 truncate">
                {formatCurrency(totalRevenue)}
              </h3>
            </div>
            <DollarSign className="text-green-600 flex-shrink-0 ml-2" size={40} />
          </div>
        </Card>

        {/* Cantidad de Ventas */}
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-blue-700 mb-1">Cantidad de Ventas</p>
              <h3 className="text-2xl sm:text-3xl font-bold text-blue-800">{salesCount}</h3>
            </div>
            <Receipt className="text-blue-600 flex-shrink-0 ml-2" size={40} />
          </div>
        </Card>

        {/* Ticket Promedio */}
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-purple-700 mb-1">Ticket Promedio</p>
              <h3 className="text-2xl sm:text-3xl font-bold text-purple-800 truncate">
                {formatCurrency(averageTicket)}
              </h3>
            </div>
            <TrendingUp className="text-purple-600 flex-shrink-0 ml-2" size={40} />
          </div>
        </Card>
      </div>

      {/* Gráfico de Ventas */}
      <Card className="mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
          📈 Evolución de Ventas
        </h2>
        
        {chartData.length > 0 ? (
          <div className="w-full overflow-x-auto">
            <div className="min-w-[300px]">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="dia" 
                    tick={{ fontSize: 12 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip 
                    formatter={(value) => formatCurrency(value)}
                    labelStyle={{ color: '#333', fontSize: 12 }}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="ventas" fill="#3b82f6" name="Ventas ($)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 text-sm">
            No hay datos para mostrar en el período seleccionado
          </div>
        )}
      </Card>

      {/* Resumen por Medio de Pago */}
      <Card className="mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4 flex items-center gap-2">
          <CreditCard size={20} className="flex-shrink-0" />
          <span>Resumen por Medio de Pago</span>
        </h2>
        
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <div className="inline-block min-w-full align-middle">
            <div className="overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-3 sm:px-4 py-3 text-left text-xs font-semibold text-gray-700">
                      Método
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-center text-xs font-semibold text-gray-700">
                      Cant.
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-right text-xs font-semibold text-gray-700">
                      Total
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-right text-xs font-semibold text-gray-700">
                      %
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Object.entries(paymentSummary).map(([key, data]) => {
                    const percentage = totalRevenue > 0 ? (data.total / totalRevenue * 100).toFixed(1) : 0;
                    
                    return (
                      <tr key={key} className="hover:bg-gray-50">
                        <td className="px-3 sm:px-4 py-3 text-xs sm:text-sm whitespace-nowrap">
                          {data.label}
                        </td>
                        <td className="px-3 sm:px-4 py-3 text-center text-xs sm:text-sm font-medium">
                          {data.count}
                        </td>
                        <td className="px-3 sm:px-4 py-3 text-right text-xs sm:text-sm font-semibold text-green-600 whitespace-nowrap">
                          {formatCurrency(data.total)}
                        </td>
                        <td className="px-3 sm:px-4 py-3 text-right text-xs sm:text-sm text-gray-600">
                          {percentage}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-100 font-bold">
                    <td className="px-3 sm:px-4 py-3 text-xs sm:text-sm">TOTAL</td>
                    <td className="px-3 sm:px-4 py-3 text-center text-xs sm:text-sm">{salesCount}</td>
                    <td className="px-3 sm:px-4 py-3 text-right text-xs sm:text-sm text-green-700 whitespace-nowrap">
                      {formatCurrency(totalRevenue)}
                    </td>
                    <td className="px-3 sm:px-4 py-3 text-right text-xs sm:text-sm">100%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </Card>

      {/* Notas Contables */}
      <Card className="mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-3 sm:mb-4">
          📝 Notas Contables del Período
        </h2>
        
        <p className="text-xs sm:text-sm text-gray-600 mb-3">
          Agregá observaciones, aclaraciones o recordatorios sobre este período contable.
        </p>
        
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ejemplo: Descuento especial del 20% aplicado en todas las ventas por promoción de fin de mes..."
          className="w-full h-24 sm:h-32 px-3 sm:px-4 py-2 sm:py-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
        
        <Button 
          variant="primary" 
          icon={isSavingNotes ? Loader2 : null}
          onClick={handleSaveNotes}
          disabled={isSavingNotes}
          className="mt-3 w-full sm:w-auto"
          size="sm"
        >
          {isSavingNotes ? 'Guardando...' : 'Guardar Notas'}
        </Button>
      </Card>

      {/* Botón de Descarga de Reporte */}
      <Card className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold mb-1 sm:mb-2">Reporte Contable Completo</h3>
            <p className="text-xs sm:text-sm text-blue-100">
              Descargá un PDF con toda la información del período
            </p>
          </div>
          <Button 
            variant="outline" 
            icon={FileDown}
            onClick={handleDownloadReport}
            className="bg-white text-blue-600 hover:bg-blue-50 border-white w-full sm:w-auto flex-shrink-0"
            size="sm"
          >
            Descargar PDF
          </Button>
        </div>
      </Card>
    </Layout>
  );
};

export default Contador;
