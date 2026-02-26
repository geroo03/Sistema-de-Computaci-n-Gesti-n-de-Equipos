// ============================================
// CONTROLADOR DE PRODUCTOS
// ============================================

import prisma from '../utils/prisma.js';

/**
 * GET /api/products
 * Listar todos los productos del negocio
 */
export const getProducts = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const products = await prisma.product.findMany({
      where: { businessId },
      orderBy: { createdAt: 'desc' }
    });

    // Convertir Decimal a número para el frontend
    const formattedProducts = products.map(p => ({
      ...p,
      price: parseFloat(p.price)
    }));

    res.json({
      success: true,
      data: formattedProducts
    });

  } catch (error) {
    console.error('Error obteniendo productos:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener productos'
    });
  }
};

/**
 * GET /api/products/:id
 * Obtener un producto específico
 */
export const getProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const businessId = req.user.businessId;

    const product = await prisma.product.findFirst({
      where: { id, businessId }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    res.json({
      success: true,
      data: {
        ...product,
        price: parseFloat(product.price)
      }
    });

  } catch (error) {
    console.error('Error obteniendo producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener producto'
    });
  }
};

/**
 * POST /api/products
 * Crear nuevo producto
 */
export const createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, category } = req.body;
    const businessId = req.user.businessId;

    // Validar campos requeridos
    if (!name || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Nombre y precio son requeridos'
      });
    }

    // Validar precio positivo
    if (price < 0) {
      return res.status(400).json({
        success: false,
        message: 'El precio debe ser mayor o igual a 0'
      });
    }

    const product = await prisma.product.create({
      data: {
        businessId,
        name,
        description: description || null,
        price,
        stock: stock || 0,
        category: category || null
      }
    });

    res.status(201).json({
      success: true,
      message: 'Producto creado exitosamente',
      data: {
        ...product,
        price: parseFloat(product.price)
      }
    });

  } catch (error) {
    console.error('Error creando producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al crear producto'
    });
  }
};

/**
 * PUT /api/products/:id
 * Actualizar producto
 */
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock, category } = req.body;
    const businessId = req.user.businessId;

    // Verificar que el producto existe y pertenece al negocio
    const existingProduct = await prisma.product.findFirst({
      where: { id, businessId }
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    // Construir objeto de actualización
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = price;
    if (stock !== undefined) updateData.stock = stock;
    if (category !== undefined) updateData.category = category;

    const product = await prisma.product.update({
      where: { id },
      data: updateData
    });

    res.json({
      success: true,
      message: 'Producto actualizado',
      data: {
        ...product,
        price: parseFloat(product.price)
      }
    });

  } catch (error) {
    console.error('Error actualizando producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar producto'
    });
  }
};

/**
 * DELETE /api/products/:id
 * Eliminar producto
 */
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const businessId = req.user.businessId;

    // Verificar que existe y pertenece al negocio
    const existingProduct = await prisma.product.findFirst({
      where: { id, businessId }
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    // Verificar si tiene ventas asociadas
    const salesCount = await prisma.saleItem.count({
      where: { productId: id }
    });

    if (salesCount > 0) {
      return res.status(400).json({
        success: false,
        message: `No se puede eliminar. El producto tiene ${salesCount} ventas asociadas.`
      });
    }

    await prisma.product.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Producto eliminado'
    });

  } catch (error) {
    console.error('Error eliminando producto:', error);
    res.status(500).json({
      success: false,
      message: 'Error al eliminar producto'
    });
  }
};

/**
 * PATCH /api/products/:id/stock
 * Actualizar solo el stock
 */
export const updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, operation } = req.body; // operation: 'add' | 'subtract' | 'set'
    const businessId = req.user.businessId;

    const existingProduct = await prisma.product.findFirst({
      where: { id, businessId }
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: 'Producto no encontrado'
      });
    }

    let newStock;
    switch (operation) {
      case 'add':
        newStock = existingProduct.stock + quantity;
        break;
      case 'subtract':
        newStock = existingProduct.stock - quantity;
        break;
      case 'set':
        newStock = quantity;
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Operación inválida. Use: add, subtract o set'
        });
    }

    if (newStock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock insuficiente'
      });
    }

    const product = await prisma.product.update({
      where: { id },
      data: { stock: newStock }
    });

    res.json({
      success: true,
      message: 'Stock actualizado',
      data: {
        ...product,
        price: parseFloat(product.price)
      }
    });

  } catch (error) {
    console.error('Error actualizando stock:', error);
    res.status(500).json({
      success: false,
      message: 'Error al actualizar stock'
    });
  }
};
