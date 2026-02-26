/**
 * SERVICIO DE ALMACENAMIENTO LOCAL
 * 
 * Este servicio maneja toda la persistencia de datos usando LocalStorage.
 * Incluye funciones para guardar, obtener y actualizar datos.
 * También proporciona datos de demostración para nuevos usuarios.
 */

// Claves para LocalStorage
const STORAGE_KEYS = {
  USER: 'ventafacil_user',
  PRODUCTS: 'ventafacil_products',
  SALES: 'ventafacil_sales',
  SETTINGS: 'ventafacil_settings',
};

/**
 * DATOS DE DEMOSTRACIÓN
 * Estos datos se cargan cuando un usuario nuevo ingresa a la app
 */
export const DEMO_DATA = {
  products: [
    {
      id: '1',
      name: 'Laptop HP',
      price: 45000,
      category: 'Electrónica',
      stock: 10,
      createdAt: new Date().toISOString(),
    },
    {
      id: '2',
      name: 'Mouse Logitech',
      price: 1500,
      category: 'Accesorios',
      stock: 25,
      createdAt: new Date().toISOString(),
    },
    {
      id: '3',
      name: 'Teclado Mecánico',
      price: 3500,
      category: 'Accesorios',
      stock: 15,
      createdAt: new Date().toISOString(),
    },
    {
      id: '4',
      name: 'Monitor LG 24"',
      price: 25000,
      category: 'Electrónica',
      stock: 8,
      createdAt: new Date().toISOString(),
    },
    {
      id: '5',
      name: 'Auriculares Sony',
      price: 5500,
      category: 'Audio',
      stock: 20,
      createdAt: new Date().toISOString(),
    },
  ],
  sales: [
    {
      id: '1',
      items: [
        { productId: '2', productName: 'Mouse Logitech', quantity: 2, price: 1500, total: 3000 },
      ],
      total: 3000,
      date: new Date(Date.now() - 86400000).toISOString(), // Ayer
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: '2',
      items: [
        { productId: '1', productName: 'Laptop HP', quantity: 1, price: 45000, total: 45000 },
        { productId: '3', productName: 'Teclado Mecánico', quantity: 1, price: 3500, total: 3500 },
      ],
      total: 48500,
      date: new Date().toISOString(), // Hoy
      createdAt: new Date().toISOString(),
    },
    {
      id: '3',
      items: [
        { productId: '5', productName: 'Auriculares Sony', quantity: 3, price: 5500, total: 16500 },
      ],
      total: 16500,
      date: new Date().toISOString(), // Hoy
      createdAt: new Date().toISOString(),
    },
  ],
  settings: {
    businessName: 'Mi Negocio',
    currency: 'ARS',
    initialized: true,
  },
};

export const getData = (key) => {
  try {
    const item = localStorage.getItem(STORAGE_KEYS[key]);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error(`Error al obtener datos de ${key}:`, error);
    return null;
  }
};

export const saveData = (key, data) => {
  try {
    localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Error al guardar datos en ${key}:`, error);
    return false;
  }
};

export const updateData = (key, updateFn) => {
  try {
    const currentData = getData(key);
    const newData = updateFn(currentData);
    return saveData(key, newData);
  } catch (error) {
    console.error(`Error al actualizar datos en ${key}:`, error);
    return false;
  }
};

export const deleteData = (key) => {
  try {
    localStorage.removeItem(STORAGE_KEYS[key]);
    return true;
  } catch (error) {
    console.error(`Error al eliminar datos de ${key}:`, error);
    return false;
  }
};

export const initializeDemoData = () => {
  const settings = getData('SETTINGS');
  
  if (settings?.initialized) {
    return false;
  }

  saveData('PRODUCTS', DEMO_DATA.products);
  saveData('SALES', DEMO_DATA.sales);
  saveData('SETTINGS', DEMO_DATA.settings);

  return true;
};

export const resetToDemo = () => {
  saveData('PRODUCTS', DEMO_DATA.products);
  saveData('SALES', DEMO_DATA.sales);
  saveData('SETTINGS', DEMO_DATA.settings);
  return true;
};

export const clearAllData = () => {
  Object.keys(STORAGE_KEYS).forEach((key) => {
    deleteData(key);
  });
  return true;
};

export const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export default {
  getData,
  saveData,
  updateData,
  deleteData,
  initializeDemoData,
  resetToDemo,
  clearAllData,
  generateId,
  STORAGE_KEYS,
};
