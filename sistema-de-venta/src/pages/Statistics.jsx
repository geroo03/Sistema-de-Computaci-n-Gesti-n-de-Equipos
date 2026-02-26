import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import Layout from '../components/Layout';
import Card from '../components/Card';
import Button from '../components/Button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, DollarSign, Package, Award, FileDown, Loader2 } from 'lucide-react';
import { formatCurrency, getMonthName } from '../utils/formatters';
import { generateMonthlySalesReport } from '../utils/pdfGenerator';

const Statistics = () => {
  const { sales, getStats, settings } = useApp();
  const [stats, setStats] = useState({
    totalSales: 0,
    totalRevenue: 0,
    monthSales: 0,
    monthRevenue: 0,
    topProduct: 'N/A',
    productSales: {}
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await getStats();
        setStats(data);
      } catch (error) {
        console.error('Error cargando estadísticas:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadStats();
  }, [getStats]);

  // Obtener ventas del mes actual
  const today = new Date();
  const monthSales = sales.filter(sale => {
    const saleDate = new Date(sale.date || sale.createdAt);
    return saleDate.getMonth() === today.getMonth() &&
           saleDate.getFullYear() === today.getFullYear();
  });

  // Función para descargar reporte mensual
  const handleDownloadMonthlyReport = () => {
    if (monthSales.length === 0) {
      alert('No hay ventas en el mes actual para generar el reporte');
      return;
    }
    
    generateMonthlySalesReport(monthSales, stats, settings.businessName);
  };

  // Datos para gráfico de ventas por mes
  const salesByMonth = {};
  sales.forEach(sale => {
    const date = new Date(sale.date || sale.createdAt);
    const monthKey = `${getMonthName(date.getMonth())} ${date.getFullYear()}`;
    if (!salesByMonth[monthKey]) {
      salesByMonth[monthKey] = { month: monthKey, ventas: 0, ingresos: 0 };
    }
    salesByMonth[monthKey].ventas += 1;
    salesByMonth[monthKey].ingresos += sale.total;
  });
  const monthlyData = Object.values(salesByMonth);

  // Datos para gráfico de productos más vendidos
  const productData = Object.entries(stats.productSales || {})
    .map(([id, data]) => ({
      name: data.name,
      cantidad: data.quantity,
      ingresos: data.revenue,
    }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 5);

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  if (isLoading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-64">
          <Loader2 className="animate-spin text-primary-600 mb-4" size={48} />
          <p className="text-gray-600">Cargando estadísticas...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Estadísticas</h1>
          <p className="text-gray-600 mt-2">Análisis de ventas y rendimiento</p>
        </div>
        <Button
          variant="success"
          icon={FileDown}
          onClick={handleDownloadMonthlyReport}
          className="mt-4 md:mt-0"
        >
          Descargar Reporte del Mes
        </Button>
      </div>

      {/* Resumen de estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card hover>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-full">
              <TrendingUp className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Ventas</p>
              <p className="text-2xl font-bold text-gray-800">{stats.totalSales}</p>
            </div>
          </div>
        </Card>

        <Card hover>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-50 rounded-full">
              <DollarSign className="text-green-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Ingresos Totales</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalRevenue)}</p>
            </div>
          </div>
        </Card>

        <Card hover>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-50 rounded-full">
              <Package className="text-purple-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Ventas del Mes</p>
              <p className="text-2xl font-bold text-purple-600">{stats.monthSales}</p>
            </div>
          </div>
        </Card>

        <Card hover>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-50 rounded-full">
              <Award className="text-yellow-600" size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-600">Producto Estrella</p>
              <p className="text-lg font-bold text-gray-800">{stats.topProduct}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Gráfico de ventas por mes */}
      <Card className="mb-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6">Ventas e Ingresos por Mes</h2>
        {monthlyData.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No hay datos suficientes para mostrar</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip 
                formatter={(value, name) => {
                  if (name === 'ingresos') return formatCurrency(value);
                  return value;
                }}
              />
              <Legend />
              <Bar yAxisId="left" dataKey="ventas" fill="#0ea5e9" name="Cantidad de Ventas" />
              <Bar yAxisId="right" dataKey="ingresos" fill="#10b981" name="Ingresos (ARS)" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* Gráfico de productos más vendidos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-xl font-bold text-gray-800 mb-6">Top 5 Productos Más Vendidos</h2>
          {productData.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No hay datos suficientes</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={productData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, cantidad }) => `${name}: ${cantidad}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="cantidad"
                >
                  {productData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="text-xl font-bold text-gray-800 mb-6">Ranking de Productos</h2>
          {productData.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No hay datos suficientes</p>
          ) : (
            <div className="space-y-3">
              {productData.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-600 text-white font-bold">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-gray-800">{product.name}</p>
                      <p className="text-sm text-gray-600">{product.cantidad} unidades vendidas</p>
                    </div>
                  </div>
                  <span className="font-bold text-green-600">
                    {formatCurrency(product.ingresos)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default Statistics;
