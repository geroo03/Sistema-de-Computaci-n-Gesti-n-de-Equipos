import { useEffect, useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import Card from '../components/Card';
import Button from '../components/Button';
import Loading from '../components/Loading';
import { 
  TrendingUp, 
  DollarSign, 
  ShoppingCart, 
  Package,
  Calendar,
  Award,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const Dashboard = () => {
  const { user, business } = useAuth();
  const { getStats, refreshData, products = [], loading } = useApp();
  const [stats, setStats] = useState({
    totalSales: 0,
    totalRevenue: 0,
    todaySales: 0,
    todayRevenue: 0,
    monthSales: 0,
    monthRevenue: 0,
    topProduct: 'N/A',
    lowStockCount: 0
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      setError(null);
      const data = await getStats();
      if (data) {
        setStats(data);
      }
    } catch (err) {
      console.error('Error cargando estadísticas:', err);
      setError(err.message || 'Error al cargar estadísticas');
    } finally {
      setLoadingStats(false);
    }
  }, [getStats]);

  useEffect(() => {
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefresh = async () => {
    await loadStats();
  };

  if (loadingStats) {
    return (
      <Layout>
        <Loading fullScreen={false} />
      </Layout>
    );
  }

  const statCards = [
    {
      title: 'Total de Ventas',
      value: stats.totalSales || 0,
      icon: ShoppingCart,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgLight: 'bg-blue-50',
    },
    {
      title: 'Ingresos Totales',
      value: formatCurrency(stats.totalRevenue || 0),
      icon: DollarSign,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgLight: 'bg-green-50',
    },
    {
      title: 'Ventas Hoy',
      value: stats.todaySales || 0,
      icon: Calendar,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      bgLight: 'bg-purple-50',
    },
    {
      title: 'Ingresos Hoy',
      value: formatCurrency(stats.todayRevenue || 0),
      icon: TrendingUp,
      color: 'bg-orange-500',
      textColor: 'text-orange-600',
      bgLight: 'bg-orange-50',
    },
  ];

  return (
    <Layout>
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">
              ¡Bienvenido, {user?.name}! 👋
            </h1>
            <p className="text-gray-600 mt-2">
              {business?.name || 'Tu negocio'} - Resumen del día
            </p>
          </div>
          <Button 
            variant="outline" 
            icon={RefreshCw} 
            onClick={handleRefresh}
            size="sm"
          >
            Actualizar
          </Button>
        </div>
      </div>

      {error && (
        <Card className="mb-6 bg-red-50 border-red-200">
          <div className="flex items-center gap-3 text-red-700">
            <AlertCircle size={24} />
            <div>
              <p className="font-semibold">Error de conexión</p>
              <p className="text-sm">{error} - Los datos mostrados pueden no estar actualizados.</p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
        {statCards.map((stat, index) => (
          <Card key={index} hover>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-gray-600 mb-1 truncate">{stat.title}</p>
                <p className={`text-lg sm:text-xl md:text-2xl font-bold ${stat.textColor} truncate`}>
                  {stat.value}
                </p>
              </div>
              <div className={`flex-shrink-0 p-2 sm:p-3 rounded-full ${stat.bgLight}`}>
                <stat.icon className={stat.textColor} size={20} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-indigo-50 rounded-full">
              <Calendar className="text-indigo-600" size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-800">Este Mes</h2>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Ventas del mes</span>
              <span className="font-bold text-gray-800">{stats.monthSales || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Ingresos del mes</span>
              <span className="font-bold text-green-600">
                {formatCurrency(stats.monthRevenue || 0)}
              </span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-yellow-50 rounded-full">
              <Award className="text-yellow-600" size={24} />
            </div>
            <h2 className="text-xl font-bold text-gray-800">Producto Estrella</h2>
          </div>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Más vendido</span>
              <span className="font-bold text-gray-800">{stats.topProduct || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
              <span className="text-gray-600">Unidades vendidas</span>
              <span className="font-bold text-primary-600">
                {stats.topProductQuantity || 0}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-teal-50 rounded-full">
            <Package className="text-teal-600" size={24} />
          </div>
          <h2 className="text-xl font-bold text-gray-800">Inventario</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg">
            <p className="text-sm text-teal-700 mb-1">Total de productos</p>
            <p className="text-3xl font-bold text-teal-600">{(products || []).length}</p>
          </div>
          <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
            <p className="text-sm text-blue-700 mb-1">Stock total</p>
            <p className="text-3xl font-bold text-blue-600">
              {(products || []).reduce((sum, p) => sum + (p.stock || 0), 0)}
            </p>
          </div>
          <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-lg">
            <p className="text-sm text-red-700 mb-1">Stock bajo (&lt;10)</p>
            <p className="text-3xl font-bold text-red-600">
              {(products || []).filter(p => p.stock < 10).length}
            </p>
          </div>
        </div>

        {(products || []).filter(p => p.stock < 10).length > 0 && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-semibold text-yellow-800">Atención: Stock bajo</p>
              <p className="text-sm text-yellow-700 mt-1">
                Hay {(products || []).filter(p => p.stock < 10).length} producto(s) con stock menor a 10 unidades
              </p>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-xl font-bold text-gray-800 mb-4">Acciones Rápidas</h2>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            icon={RefreshCw}
            onClick={handleRefresh}
            disabled={loadingStats}
          >
            {loadingStats ? 'Actualizando...' : 'Actualizar Datos'}
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/ventas'}
          >
            Nueva Venta
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.href = '/productos'}
          >
            Gestionar Productos
          </Button>
        </div>
        
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            💡 <strong>Tip:</strong> Los datos se sincronizan automáticamente con el servidor.
            Tu rol: <strong>{user?.role}</strong>
          </p>
        </div>
      </Card>
    </Layout>
  );
};

export default Dashboard;
