import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { LogIn, UserCircle, Mail, Lock } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!formData.email.trim()) {
        throw new Error('El email es requerido');
      }
      if (!formData.password) {
        throw new Error('La contraseña es requerida');
      }

      await login(formData.email, formData.password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (userType) => {
    const credentials = {
      admin: { email: 'admin@demo.com', password: 'demo123' },
      employee: { email: 'empleado@demo.com', password: 'demo123' },
      accountant: { email: 'contador@demo.com', password: 'demo123' },
    };
    setFormData(credentials[userType]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-full mb-4">
            <UserCircle className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">VentaFácil</h1>
          <p className="text-gray-500 mt-2">Sistema de Gestión de Ventas</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="usuario@ejemplo.com"
            icon={Mail}
            required
          />

          <Input
            label="Contraseña"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Ingrese su contraseña"
            icon={Lock}
            required
          />

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={loading}
            icon={LogIn}
          >
            {loading ? 'Ingresando...' : 'Iniciar Sesión'}
          </Button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">Cuentas de prueba</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDemoLogin('admin')}
          >
            Admin
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDemoLogin('employee')}
          >
            Empleado
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDemoLogin('accountant')}
          >
            Contador
          </Button>
        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800 font-medium mb-2">Credenciales de prueba:</p>
          <div className="text-xs text-blue-700 space-y-1">
            <p><strong>Admin:</strong> admin@demo.com</p>
            <p><strong>Empleado:</strong> empleado@demo.com</p>
            <p><strong>Contador:</strong> contador@demo.com</p>
            <p className="mt-2"><strong>Password:</strong> demo123</p>
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>🚀 Conectado a API REST + PostgreSQL</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
