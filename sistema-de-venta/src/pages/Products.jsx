import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import { Plus, Edit2, Trash2, Package, Search, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

const Products = () => {
  const { products, addProduct, updateProduct, deleteProduct, loading } = useApp();
  const { isAdmin, isEmployee } = useAuth();
  const canEdit = isAdmin || isEmployee;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [formData, setFormData] = useState({ name: '', price: '', category: '', stock: '', description: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const categories = [
    { value: 'Electrónica', label: 'Electrónica' },
    { value: 'Accesorios', label: 'Accesorios' },
    { value: 'Audio', label: 'Audio' },
    { value: 'Computación', label: 'Computación' },
    { value: 'Componentes', label: 'Componentes' },
    { value: 'Cables', label: 'Cables' },
    { value: 'Otros', label: 'Otros' },
  ];

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData({ name: '', price: '', category: '', stock: '', description: '' });
    setErrors({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      price: product.price,
      category: product.category || '',
      stock: product.stock,
      description: product.description || '',
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'El nombre es requerido';
    if (!formData.price || formData.price <= 0) newErrors.price = 'El precio debe ser mayor a 0';
    if (formData.stock === '' || formData.stock < 0) newErrors.stock = 'El stock debe ser mayor o igual a 0';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const productData = {
      name: formData.name.trim(),
      price: parseFloat(formData.price),
      category: formData.category || null,
      stock: parseInt(formData.stock),
      description: formData.description?.trim() || null,
    };

    try {
      setSubmitting(true);
      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
      } else {
        await addProduct(productData);
      }
      setIsModalOpen(false);
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product) => {
    if (window.confirm(`¿Eliminar "${product.name}"?`)) {
      try {
        await deleteProduct(product.id);
      } catch (error) {
        alert(error.message);
      }
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (product.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !filterCategory || product.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Productos</h1>
          <p className="text-gray-600 mt-2">Gestiona tu inventario</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={handleOpenCreate} className="mt-4 md:mt-0">
          Nuevo Producto
        </Button>
      </div>

      <Card className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar productos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <Select
            name="category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            options={categories}
            placeholder="Todas las categorías"
          />
        </div>
      </Card>

      {filteredProducts.length === 0 ? (
        <Card>
          <div className="text-center py-12">
            <Package className="mx-auto text-gray-400 mb-4" size={64} />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No hay productos</h3>
            <p className="text-gray-500">
              {products.length === 0 ? 'Agrega tu primer producto para comenzar' : 'No se encontraron productos con ese filtro'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <Card key={product.id} hover>
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-800 mb-1">{product.name}</h3>
                  <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 text-xs font-semibold rounded-full">
                    {product.category}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Precio:</span>
                  <span className="font-bold text-green-600">{formatCurrency(product.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Stock:</span>
                  <span className={`font-bold ${product.stock < 10 ? 'text-red-600' : 'text-gray-800'}`}>
                    {product.stock} unidades
                  </span>
                </div>
              </div>

              {product.stock < 10 && (
                <div className="mb-4 p-2 bg-yellow-50 border border-yellow-200 rounded flex items-center gap-2">
                  <AlertCircle size={16} className="text-yellow-600" />
                  <span className="text-xs text-yellow-700">Stock bajo</span>
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" size="sm" icon={Edit2} onClick={() => handleOpenEdit(product)} className="flex-1">
                  Editar
                </Button>
                <Button variant="danger" size="sm" icon={Trash2} onClick={() => handleDelete(product)} className="flex-1">
                  Eliminar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProduct ? 'Editar Producto' : 'Nuevo Producto'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nombre del producto" name="name" value={formData.name} onChange={handleChange} placeholder="Ej: Laptop HP" required error={errors.name} />
          <Input label="Precio" name="price" type="number" step="0.01" min="0" value={formData.price} onChange={handleChange} placeholder="0.00" required error={errors.price} />
          <Select label="Categoría" name="category" value={formData.category} onChange={handleChange} options={categories} required error={errors.category} />
          <Input label="Stock" name="stock" type="number" min="0" value={formData.stock} onChange={handleChange} placeholder="0" required error={errors.stock} />
          {errors.form && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{errors.form}</div>
          )}
          <div className="flex gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="flex-1">Cancelar</Button>
            <Button type="submit" variant="primary" className="flex-1">
              {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default Products;
