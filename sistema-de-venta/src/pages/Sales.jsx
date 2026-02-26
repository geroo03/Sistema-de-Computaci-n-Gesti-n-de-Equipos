import { useState } from 'react';
import { useApp } from '../context/AppContext';
import Layout from '../components/Layout';
import Card from '../components/Card';
import Button from '../components/Button';
import Select from '../components/Select';
import Input from '../components/Input';
import Modal from '../components/Modal';
import { ShoppingCart, Plus, Trash2, FileDown, CheckCircle, Loader2, Search, RotateCcw, X } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { generateSalePDF } from '../utils/pdfGenerator';
import { refundService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Sales = () => {
  const { products, sales, addSale, settings, refreshSales } = useApp();
  const { user } = useAuth();
  const [cart, setCart] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('efectivo');
  const [customerName, setCustomerName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modal de devolución
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [refundItems, setRefundItems] = useState([]);
  const [refundReason, setRefundReason] = useState('');
  const [refundLoading, setRefundLoading] = useState(false);

  // Métodos de pago disponibles
  const paymentMethods = [
    { value: 'efectivo', label: '💵 Efectivo' },
    { value: 'tarjeta_debito', label: '💳 Tarjeta de Débito' },
    { value: 'tarjeta_credito', label: '💳 Tarjeta de Crédito' },
    { value: 'transferencia', label: '🏦 Transferencia' },
  ];

  // Mapa de métodos de pago del backend
  const backendPaymentMap = {
    'CASH': 'efectivo',
    'DEBIT_CARD': 'tarjeta_debito',
    'CREDIT_CARD': 'tarjeta_credito',
    'BANK_TRANSFER': 'transferencia'
  };

  const handleAddToCart = () => {
    if (!selectedProductId) {
      setError('Selecciona un producto');
      return;
    }

    const product = products.find(p => p.id === selectedProductId);
    if (!product) return;

    if (quantity > product.stock) {
      setError(`Stock insuficiente. Disponible: ${product.stock}`);
      return;
    }

    const existingItem = cart.find(item => item.productId === selectedProductId);
    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity > product.stock) {
        setError(`Stock insuficiente. Disponible: ${product.stock}`);
        return;
      }
      setCart(cart.map(item =>
        item.productId === selectedProductId
          ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
          : item
      ));
    } else {
      setCart([...cart, {
        productId: product.id,
        productName: product.name,
        quantity: quantity,
        price: product.price,
        total: quantity * product.price,
      }]);
    }

    setSelectedProductId('');
    setQuantity(1);
    setError('');
  };

  const handleRemoveFromCart = (productId) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    const product = products.find(p => p.id === productId);
    if (newQuantity > product.stock) {
      setError(`Stock insuficiente para ${product.name}. Disponible: ${product.stock}`);
      return;
    }

    setCart(cart.map(item =>
      item.productId === productId
        ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
        : item
    ));
    setError('');
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + item.total, 0);
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      setError('Agrega productos al carrito');
      return;
    }

    setIsLoading(true);
    try {
      await addSale({
        items: cart,
        total: calculateTotal(),
        paymentMethod: paymentMethod,
        customerName: customerName.trim() || null,
      });
      
      setSuccess('¡Venta registrada exitosamente!');
      setCart([]);
      setPaymentMethod('efectivo');
      setCustomerName('');
      setError('');
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Funciones de devolución
  const handleOpenRefundModal = (sale) => {
    if (sale.isRefunded) {
      setError('Esta venta ya fue completamente devuelta');
      return;
    }
    setSelectedSale(sale);
    setRefundItems(sale.items.map(item => ({
      ...item,
      refundQuantity: 0
    })));
    setRefundReason('');
    setRefundModalOpen(true);
  };

  const handleRefundQuantityChange = (productId, qty) => {
    setRefundItems(refundItems.map(item =>
      item.productId === productId
        ? { ...item, refundQuantity: Math.min(parseInt(qty) || 0, item.quantity) }
        : item
    ));
  };

  const handleProcessRefund = async () => {
    const itemsToRefund = refundItems.filter(item => item.refundQuantity > 0);
    
    if (itemsToRefund.length === 0) {
      setError('Selecciona al menos un producto para devolver');
      return;
    }

    setRefundLoading(true);
    try {
      await refundService.create({
        saleId: selectedSale.id,
        items: itemsToRefund.map(item => ({
          productId: item.productId,
          quantity: item.refundQuantity
        })),
        reason: refundReason || 'Sin especificar'
      });

      setSuccess('¡Devolución procesada exitosamente!');
      setRefundModalOpen(false);
      setSelectedSale(null);
      
      // Refrescar ventas
      if (refreshSales) {
        await refreshSales();
      }
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefundLoading(false);
    }
  };

  // Filtrar ventas por búsqueda
  const filteredSales = sales.filter(sale => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      (sale.saleCode && sale.saleCode.toLowerCase().includes(search)) ||
      (sale.customerName && sale.customerName.toLowerCase().includes(search))
    );
  });

  const handleDownloadPDF = (sale) => {
    generateSalePDF(sale, settings.businessName);
  };

  const productOptions = products
    .filter(p => p.stock > 0)
    .map(p => ({
      value: p.id,
      label: `${p.name} - Stock: ${p.stock} - ${formatCurrency(p.price)}`,
    }));

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Nueva Venta</h1>
        <p className="text-gray-600 mt-2">Registra una nueva venta</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Agregar Productos</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Select
                name="product"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                options={productOptions}
                placeholder="Seleccionar producto..."
                className="md:col-span-2"
              />
              <Input
                type="number"
                name="quantity"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                min="1"
                placeholder="Cantidad"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nombre del Cliente (opcional)</label>
                <Input
                  type="text"
                  name="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nombre del comprador..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Método de Pago</label>
                <Select
                  name="paymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  options={paymentMethods}
                />
              </div>
            </div>
            <Button variant="primary" icon={Plus} onClick={handleAddToCart} className="mt-4 w-full md:w-auto">
              Agregar al Carrito
            </Button>
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
                <CheckCircle size={20} />
                {success}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Carrito de Compra</h2>
            {cart.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500">El carrito está vacío</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">{item.productName}</h3>
                      <p className="text-sm text-gray-600">{formatCurrency(item.price)} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleUpdateQuantity(item.productId, parseInt(e.target.value) || 1)}
                        min="1"
                        className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                      />
                      <span className="font-bold text-green-600 w-24 text-right">
                        {formatCurrency(item.total)}
                      </span>
                      <Button variant="danger" size="sm" icon={Trash2} onClick={() => handleRemoveFromCart(item.productId)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div>
          <Card>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Resumen</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-600">
                <span>Productos:</span>
                <span>{cart.length}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Items totales:</span>
                <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
              </div>
              <div className="border-t pt-3 mt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-800">TOTAL:</span>
                  <span className="text-2xl font-bold text-green-600">
                    {formatCurrency(calculateTotal())}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 mb-6">
              <Select
                label="Método de Pago"
                name="paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                options={paymentMethods}
                required
              />
            </div>

            <Button
              variant="success"
              icon={isLoading ? Loader2 : CheckCircle}
              onClick={handleCompleteSale}
              disabled={cart.length === 0 || isLoading}
              fullWidth
            >
              {isLoading ? 'Procesando...' : 'Completar Venta'}
            </Button>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <h2 className="text-xl font-bold text-gray-800">Ventas Recientes</h2>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar por código o cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
        {filteredSales.length === 0 ? (
          <p className="text-center text-gray-500 py-4">
            {searchTerm ? 'No se encontraron ventas con ese criterio' : 'No hay ventas registradas'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Código</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Fecha</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Cliente</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Items</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Pago</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Total</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.slice().reverse().slice(0, 10).map((sale) => {
                  const frontendMethod = backendPaymentMap[sale.paymentMethod] || sale.paymentMethod;
                  const paymentLabel = paymentMethods.find(m => m.value === frontendMethod)?.label || '💵 Efectivo';
                  const saleDate = sale.date || sale.createdAt;
                  return (
                    <tr key={sale.id} className={`border-b hover:bg-gray-50 ${sale.isRefunded ? 'opacity-60 bg-red-50' : ''}`}>
                      <td className="py-3 px-4">
                        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                          {sale.saleCode || 'N/A'}
                        </span>
                        {sale.isRefunded && (
                          <span className="ml-2 text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                            Devuelto
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm">{saleDate ? formatDateTime(saleDate) : 'Sin fecha'}</td>
                      <td className="py-3 px-4 text-sm">{sale.customerName || '-'}</td>
                      <td className="py-3 px-4 text-sm">{(sale.items || []).length} producto(s)</td>
                      <td className="py-3 px-4 text-sm">{paymentLabel}</td>
                      <td className="py-3 px-4 text-right font-semibold text-green-600">
                        {formatCurrency(sale.total)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button variant="outline" size="sm" icon={FileDown} onClick={() => handleDownloadPDF(sale)}>
                            PDF
                          </Button>
                          {user?.role === 'ADMIN' && !sale.isRefunded && (
                            <Button 
                              variant="danger" 
                              size="sm" 
                              icon={RotateCcw} 
                              onClick={() => handleOpenRefundModal(sale)}
                              title="Procesar devolución"
                            >
                              Devolver
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal de Devolución */}
      <Modal
        isOpen={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title={`Devolución - ${selectedSale?.saleCode || ''}`}
      >
        {selectedSale && (
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">
                Cliente: <span className="font-semibold">{selectedSale.customerName || 'No registrado'}</span>
              </p>
              <p className="text-sm text-gray-600">
                Total original: <span className="font-semibold text-green-600">{formatCurrency(selectedSale.total)}</span>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Selecciona productos a devolver:
              </label>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {refundItems.map((item) => (
                  <div key={item.productId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-sm text-gray-500">
                        {formatCurrency(item.price)} x {item.quantity} = {formatCurrency(item.total)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">Devolver:</span>
                      <input
                        type="number"
                        min="0"
                        max={item.quantity}
                        value={item.refundQuantity}
                        onChange={(e) => handleRefundQuantityChange(item.productId, e.target.value)}
                        className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                      />
                      <span className="text-sm text-gray-500">/ {item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Motivo de la devolución:
              </label>
              <textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Describe el motivo de la devolución..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows={3}
              />
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-800">
                <strong>Total a devolver:</strong>{' '}
                {formatCurrency(
                  refundItems.reduce((sum, item) => sum + (item.refundQuantity * item.price), 0)
                )}
              </p>
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setRefundModalOpen(false)}>
                Cancelar
              </Button>
              <Button 
                variant="danger" 
                icon={refundLoading ? Loader2 : RotateCcw}
                onClick={handleProcessRefund}
                disabled={refundLoading}
              >
                {refundLoading ? 'Procesando...' : 'Procesar Devolución'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
};

export default Sales;
