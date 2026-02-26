import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { productService, saleService, dashboardService } from '../services/api';
import { useAuth } from './AuthContext';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const { isAuthenticated, business } = useAuth();
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Cargar datos cuando el usuario está autenticado
  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const [productsData, salesResponse] = await Promise.all([
        productService.getAll(),
        saleService.getAll()
      ]);
      
      setProducts(productsData);
      setSales(salesResponse.data);
    } catch (err) {
      console.error('Error cargando datos:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    } else {
      setProducts([]);
      setSales([]);
      setStats(null);
    }
  }, [isAuthenticated, loadData]);

  // PRODUCTOS
  const addProduct = async (productData) => {
    try {
      setError(null);
      const newProduct = await productService.create(productData);
      setProducts(prev => [...prev, newProduct]);
      return newProduct;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateProduct = async (productId, updates) => {
    try {
      setError(null);
      const updatedProduct = await productService.update(productId, updates);
      setProducts(prev => prev.map(p => p.id === productId ? updatedProduct : p));
      return updatedProduct;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const deleteProduct = async (productId) => {
    try {
      setError(null);
      await productService.delete(productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const getProduct = (productId) => {
    return products.find((product) => product.id === productId);
  };

  // VENTAS
  const addSale = async (saleData) => {
    try {
      setError(null);
      const newSale = await saleService.create(saleData);
      setSales(prev => [newSale, ...prev]);
      // Recargar productos para actualizar stock
      const updatedProducts = await productService.getAll();
      setProducts(updatedProducts);
      return newSale;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const getSale = (saleId) => {
    return sales.find((sale) => sale.id === saleId);
  };

  const deleteSale = async (saleId) => {
    try {
      setError(null);
      await saleService.delete(saleId);
      setSales(prev => prev.filter(s => s.id !== saleId));
      // Recargar productos para actualizar stock
      const updatedProducts = await productService.getAll();
      setProducts(updatedProducts);
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // Recargar ventas con filtros
  const loadSales = async (filters = {}) => {
    try {
      setLoading(true);
      const response = await saleService.getAll(filters);
      setSales(response.data);
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Refrescar ventas (sin filtros, para actualizar después de devolución)
  const refreshSales = async () => {
    try {
      const response = await saleService.getAll();
      setSales(response.data);
      // También refrescar productos por si cambió el stock
      const updatedProducts = await productService.getAll();
      setProducts(updatedProducts);
    } catch (err) {
      console.error('Error refrescando ventas:', err);
    }
  };

  // ESTADÍSTICAS
  const getStats = async () => {
    try {
      const data = await dashboardService.getStats();
      setStats(data);
      return data;
    } catch (err) {
      console.error('Error obteniendo estadísticas:', err);
      throw err;
    }
  };

  const getChartData = async (period = 'week') => {
    try {
      return await dashboardService.getChartData(period);
    } catch (err) {
      console.error('Error obteniendo datos de gráficos:', err);
      throw err;
    }
  };

  const getTopProducts = async (limit = 5) => {
    try {
      return await dashboardService.getTopProducts(limit);
    } catch (err) {
      console.error('Error obteniendo top productos:', err);
      throw err;
    }
  };

  const getRecentSales = async (limit = 10) => {
    try {
      return await dashboardService.getRecentSales(limit);
    } catch (err) {
      console.error('Error obteniendo ventas recientes:', err);
      throw err;
    }
  };

  // Refrescar todos los datos
  const refreshData = () => {
    return loadData();
  };

  const value = {
    products,
    sales,
    stats,
    loading,
    error,
    businessName: business?.name || 'Mi Negocio',
    settings: {
      businessName: business?.name || 'Mi Negocio',
      phone: business?.phone || '',
      address: business?.address || ''
    },
    // Productos
    addProduct,
    updateProduct,
    deleteProduct,
    getProduct,
    // Ventas
    addSale,
    getSale,
    deleteSale,
    loadSales,
    refreshSales,
    // Estadísticas
    getStats,
    getChartData,
    getTopProducts,
    getRecentSales,
    // Utilidades
    refreshData,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp debe usarse dentro de un AppProvider');
  }
  return context;
};

export default AppContext;
