// ============================================
// SERVICIO API - Comunicación con el Backend
// ============================================

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/**
 * Cliente HTTP base con manejo de autenticación
 */
class ApiService {
  constructor() {
    this.baseUrl = API_URL;
  }

  // Obtener token del localStorage
  getToken() {
    return localStorage.getItem('ventafacil_token');
  }

  // Guardar token
  setToken(token) {
    localStorage.setItem('ventafacil_token', token);
  }

  // Eliminar token
  removeToken() {
    localStorage.removeItem('ventafacil_token');
  }

  // Headers por defecto
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  // Request genérico
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;

    const config = {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        // Si el token expiró, limpiar sesión
        if (response.status === 401) {
          this.removeToken();
          localStorage.removeItem('ventafacil_user');
          window.location.href = '/login';
        }
        throw new Error(data.message || 'Error en la solicitud');
      }

      return data;
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // GET
  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  // POST
  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  // PUT
  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  // PATCH
  patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  // DELETE
  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

// Instancia única
const api = new ApiService();

// ============================================
// SERVICIOS ESPECÍFICOS
// ============================================

/**
 * Servicio de Autenticación
 */
export const authService = {
  async register(data) {
    const response = await api.post('/auth/register', data);
    if (response.data?.token) {
      api.setToken(response.data.token);
      localStorage.setItem('ventafacil_user', JSON.stringify(response.data.user));
    }
    return response;
  },

  async login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    if (response.data?.token) {
      api.setToken(response.data.token);
      localStorage.setItem('ventafacil_user', JSON.stringify(response.data.user));
      localStorage.setItem('ventafacil_business', JSON.stringify(response.data.business));
    }
    return response;
  },

  async getMe() {
    return api.get('/auth/me');
  },

  async createUser(data) {
    return api.post('/auth/users', data);
  },

  logout() {
    api.removeToken();
    localStorage.removeItem('ventafacil_user');
    localStorage.removeItem('ventafacil_business');
  },

  isAuthenticated() {
    return !!api.getToken();
  },

  getUser() {
    const user = localStorage.getItem('ventafacil_user');
    return user ? JSON.parse(user) : null;
  },

  getBusiness() {
    const business = localStorage.getItem('ventafacil_business');
    return business ? JSON.parse(business) : null;
  }
};

/**
 * Servicio de Productos
 */
export const productService = {
  async getAll() {
    const response = await api.get('/products');
    return response.data;
  },

  async getById(id) {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  async create(product) {
    const response = await api.post('/products', product);
    return response.data;
  },

  async update(id, product) {
    const response = await api.put(`/products/${id}`, product);
    return response.data;
  },

  async delete(id) {
    return api.delete(`/products/${id}`);
  },

  async updateStock(id, quantity, operation = 'set') {
    const response = await api.patch(`/products/${id}/stock`, { quantity, operation });
    return response.data;
  }
};

/**
 * Servicio de Ventas
 */
export const saleService = {
  async getAll(filters = {}) {
    const params = new URLSearchParams();
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.paymentMethod) params.append('paymentMethod', filters.paymentMethod);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const query = params.toString();
    const response = await api.get(`/sales${query ? `?${query}` : ''}`);
    return response;
  },

  async getById(id) {
    const response = await api.get(`/sales/${id}`);
    return response.data;
  },

  async create(saleData) {
    // Convertir paymentMethod del frontend al formato del backend
    const paymentMethodMap = {
      'efectivo': 'CASH',
      'tarjeta_debito': 'DEBIT_CARD',
      'tarjeta_credito': 'CREDIT_CARD',
      'transferencia': 'BANK_TRANSFER'
    };

    const response = await api.post('/sales', {
      items: saleData.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      })),
      paymentMethod: paymentMethodMap[saleData.paymentMethod] || saleData.paymentMethod,
      notes: saleData.notes,
      customerName: saleData.customerName || null
    });
    return response.data;
  },

  async delete(id) {
    return api.delete(`/sales/${id}`);
  }
};

/**
 * Servicio de Devoluciones
 */
export const refundService = {
  async getAll(filters = {}) {
    const params = new URLSearchParams();
    if (filters.page) params.append('page', filters.page);
    if (filters.limit) params.append('limit', filters.limit);

    const query = params.toString();
    const response = await api.get(`/refunds${query ? `?${query}` : ''}`);
    return response;
  },

  async getBySale(saleId) {
    const response = await api.get(`/refunds/sale/${saleId}`);
    return response.data;
  },

  async create(refundData) {
    const response = await api.post('/refunds', {
      saleId: refundData.saleId,
      items: refundData.items,
      reason: refundData.reason
    });
    return response.data;
  }
};

/**
 * Servicio de Dashboard
 */
export const dashboardService = {
  async getStats() {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },

  async getChartData(period = 'week') {
    const response = await api.get(`/dashboard/chart-data?period=${period}`);
    return response.data;
  },

  async getTopProducts(limit = 5) {
    const response = await api.get(`/dashboard/top-products?limit=${limit}`);
    return response.data;
  },

  async getRecentSales(limit = 10) {
    const response = await api.get(`/dashboard/recent-sales?limit=${limit}`);
    return response.data;
  }
};

/**
 * Servicio de Contabilidad
 */
export const accountingService = {
  async getReport(params) {
    const queryParams = new URLSearchParams();
    queryParams.append('periodType', params.periodType);
    
    if (params.periodValue) {
      queryParams.append('periodValue', params.periodValue);
    }
    if (params.startDate) {
      queryParams.append('startDate', params.startDate);
    }
    if (params.endDate) {
      queryParams.append('endDate', params.endDate);
    }

    const response = await api.get(`/accounting/report?${queryParams.toString()}`);
    return response.data;
  },

  async saveNotes(notesData) {
    const response = await api.post('/accounting/notes', { notes: notesData });
    return response.data;
  },

  async getNotes() {
    try {
      const response = await api.get('/accounting/notes');
      return response.data || {};
    } catch (error) {
      // Si no hay notas guardadas, retornar objeto vacío
      return {};
    }
  },

  async exportData(params) {
    const queryParams = new URLSearchParams();
    queryParams.append('periodType', params.periodType);
    if (params.periodValue) queryParams.append('periodValue', params.periodValue);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const response = await api.get(`/accounting/export?${queryParams.toString()}`);
    return response.data;
  }
};

export default api;
