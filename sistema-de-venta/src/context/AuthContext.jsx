import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Verificar si hay sesión guardada al cargar
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const savedUser = authService.getUser();
        
        if (savedUser && authService.isAuthenticated()) {
          // Verificar que el token sigue siendo válido
          try {
            const response = await authService.getMe();
            setUser(response.data.user);
            setBusiness(response.data.business);
          } catch (err) {
            // Token inválido, limpiar sesión
            authService.logout();
            setUser(null);
            setBusiness(null);
          }
        }
      } catch (err) {
        console.error('Error verificando autenticación:', err);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Login con email y password
  const login = async (email, password) => {
    try {
      setError(null);
      setLoading(true);

      if (!email || !password) {
        throw new Error('Email y contraseña son requeridos');
      }

      const response = await authService.login(email, password);
      
      setUser(response.data.user);
      setBusiness(response.data.business);
      
      return response.data;
    } catch (err) {
      const message = err.message || 'Error al iniciar sesión';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  // Registro de nuevo negocio
  const register = async (data) => {
    try {
      setError(null);
      setLoading(true);

      const response = await authService.register(data);
      
      setUser(response.data.user);
      setBusiness(response.data.business);
      
      return response.data;
    } catch (err) {
      const message = err.message || 'Error al registrar';
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const logout = () => {
    authService.logout();
    setUser(null);
    setBusiness(null);
    setError(null);
  };

  // Crear nuevo usuario (solo ADMIN)
  const createUser = async (userData) => {
    try {
      const response = await authService.createUser(userData);
      return response.data;
    } catch (err) {
      throw new Error(err.message || 'Error al crear usuario');
    }
  };

  const value = {
    user,
    business,
    loading,
    error,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
    isEmployee: user?.role === 'EMPLOYEE',
    isAccountant: user?.role === 'ACCOUNTANT',
    login,
    register,
    logout,
    createUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};

export default AuthContext;
