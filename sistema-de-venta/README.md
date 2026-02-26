# 🛍️ VentaFácil - Sistema de Ventas Local

![React](https://img.shields.io/badge/React-18.2.0-blue)
![Vite](https://img.shields.io/badge/Vite-5.0-646CFF)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.3-38B2AC)
![License](https://img.shields.io/badge/License-MIT-green)

**VentaFácil** es una aplicación web moderna y completa de gestión de ventas diseñada para pequeños negocios. Funciona 100% en el navegador sin necesidad de backend ni base de datos, utilizando LocalStorage para la persistencia de datos.

---

## 🎯 Características Principales

### ✨ Funcionalidades

- **🔐 Autenticación Simulada**: Login con usuario demo o personalizado
- **📦 Gestión de Productos**: CRUD completo (Crear, Leer, Actualizar, Eliminar)
- **🛒 Registro de Ventas**: Carrito de compras con descuento automático de stock
- **� Métodos de Pago**: Efectivo, tarjeta débito/crédito, transferencia
- **�📊 Dashboard Interactivo**: Contador en tiempo real de ventas e ingresos
- **📈 Estadísticas Visuales**: Gráficos con Recharts (ventas por mes, productos más vendidos)
- **🧮 Módulo Contador**: Vista contable de solo lectura con filtros y reportes
- **📄 Generación de PDF**: Comprobantes de venta y reportes contables descargables
- **💾 Persistencia Local**: Todos los datos se guardan en LocalStorage
- **♻️ Datos de Demostración**: Reseteo rápido a datos de prueba

### 🎨 Diseño

- **Responsive**: Adaptado a móviles, tablets y escritorio
- **UI Moderna**: Interfaz limpia con Tailwind CSS
- **Iconos**: Lucide React para iconografía consistente
- **Componentes Reutilizables**: Arquitectura modular y escalable

---

## 🛠️ Tecnologías Utilizadas

| Tecnología | Versión | Propósito |
|------------|---------|-----------|
| **React** | 18.2.0 | Framework UI |
| **Vite** | 5.0.8 | Build tool y dev server |
| **React Router** | 6.20.0 | Navegación y rutas |
| **Tailwind CSS** | 3.3.6 | Estilos y diseño |
| **Recharts** | 2.10.3 | Gráficos y estadísticas |
| **jsPDF** | 2.5.1 | Generación de PDFs |
| **Lucide React** | 0.294.0 | Iconos |

---

## 📂 Estructura del Proyecto

```
sistema-de-venta/
├── public/
│   └── _redirects           # Configuración para Netlify
├── src/
│   ├── components/          # Componentes reutilizables
│   │   ├── Button.jsx
│   │   ├── Card.jsx
│   │   ├── Input.jsx
│   │   ├── Select.jsx
│   │   ├── Modal.jsx
│   │   ├── Loading.jsx
│   │   └── Layout.jsx
│   ├── context/             # Contextos de React
│   │   ├── AuthContext.jsx  # Autenticación
│   │   └── AppContext.jsx   # Estado global (productos, ventas)
│   ├── pages/               # Páginas de la aplicación
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Products.jsx
│   │   ├── Sales.jsx
│   │   ├── Statistics.jsx
│   │   └── Contador.jsx     # 🆕 Módulo contable
│   ├── services/            # Servicios y lógica de negocio
│   │   └── storage.js       # Manejo de LocalStorage
│   ├── utils/               # Utilidades
│   │   ├── formatters.js    # Formateo de moneda y fechas
│   │   └── pdfGenerator.js  # Generación de PDFs
│   ├── App.jsx              # Componente principal
│   ├── main.jsx             # Punto de entrada
│   └── index.css            # Estilos globales
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── netlify.toml             # Configuración de deploy
└── README.md
```

---

## 🚀 Instalación y Uso

### Prerrequisitos

- **Node.js** >= 16.x
- **npm** >= 7.x

### Instalación

1. **Clonar o descargar el proyecto**:
   ```bash
   cd sistema-de-venta
   ```

2. **Instalar dependencias**:
   ```bash
   npm install
   ```

3. **Iniciar servidor de desarrollo**:
   ```bash
   npm run dev
   ```

4. **Abrir en el navegador**:
   ```
   http://localhost:5173
   ```

### Credenciales de Demo

- **Usuario**: `demo`
- **Contraseña**: `demo`

> También puedes crear un usuario personalizado ingresando cualquier nombre.

---

## 📦 Build y Deploy

### Build para Producción

```bash
npm run build
```

Esto genera los archivos optimizados en la carpeta `dist/`.

### Preview del Build

```bash
npm run preview
```

### Deploy en Netlify

1. **Conectar repositorio**:
   - Ve a [Netlify](https://app.netlify.com)
   - Conecta tu repositorio de GitHub

2. **Configuración automática**:
   - Netlify detectará automáticamente la configuración de `netlify.toml`
   - Build command: `npm run build`
   - Publish directory: `dist`

3. **Deploy manual** (alternativa):
   ```bash
   npm run build
   # Arrastra la carpeta dist/ a Netlify Drop
   ```

### Variables de Entorno (Opcional)

El proyecto no requiere variables de entorno, pero puedes personalizarlo:

```env
VITE_APP_NAME=VentaFácil
VITE_BUSINESS_NAME=Mi Negocio
```

---

## 📖 Guía de Uso

### 1. **Login**
- Ingresa con las credenciales demo o crea un usuario personalizado
- Los datos se guardan automáticamente en tu navegador

### 2. **Dashboard**
- Visualiza estadísticas en tiempo real
- Contador de ventas totales e ingresos acumulados
- Alertas de stock bajo

### 3. **Productos**
- **Crear**: Click en "Nuevo Producto" y completa el formulario
- **Editar**: Click en el botón "Editar" de cualquier producto
- **Eliminar**: Click en "Eliminar" (con confirmación)
- **Buscar**: Usa la barra de búsqueda o filtro por categoría

### 4. **Ventas**
- Selecciona productos y cantidad
- Elige el método de pago (efectivo, débito, crédito, transferencia)
- Agrega al carrito
- El sistema valida automáticamente el stock disponible
- Completa la venta
- Descarga el comprobante en PDF

### 5. **Estadísticas**
- Gráficos de ventas por mes
- Top 5 productos más vendidos
- Análisis de ingresos
- Descarga reporte mensual en PDF

### 6. **Módulo Contador** 🆕
- Vista de solo lectura para análisis contable
- **Filtros**: Por día, mes o rango personalizado
- **Dashboard**: Total vendido, cantidad de ventas, ticket promedio
- **Resumen por método de pago**: Con cantidades, totales y porcentajes
- **Gráfico de evolución**: Visualización de ventas diarias
- **Notas contables**: Observaciones guardadas por período
- **Reporte PDF**: Documento contable profesional completo
- Ver documentación completa en `MODULO-CONTADOR.md`

### 7. **Utilidades**
- **Resetear Datos**: Vuelve a los datos de demostración inicial
- **Cerrar Sesión**: Limpia la sesión (los datos persisten)

---

## ⚠️ Limitaciones

Como esta es una aplicación 100% frontend SIN backend:

1. **Persistencia Local**: Los datos se guardan en LocalStorage del navegador
   - Si borras el caché, pierdes los datos
   - Los datos NO se sincronizan entre dispositivos

2. **Sin Autenticación Real**: El login es simulado
   - No hay verificación de contraseñas
   - No hay hash ni encriptación

3. **Sin Base de Datos**: 
   - Límite de ~5-10MB en LocalStorage
   - No apto para grandes volúmenes de datos

4. **Sin Sincronización**: 
   - No hay backup automático
   - Los datos son locales al navegador

---

## 🔮 Mejoras Futuras

### Con Backend

Si decides agregar un backend, podrías implementar:

- ✅ Autenticación real con JWT
- ✅ Base de datos (PostgreSQL, MongoDB)
- ✅ API REST para sincronización
- ✅ Múltiples usuarios
- ✅ Reportes avanzados
- ✅ Backup automático
- ✅ Notificaciones en tiempo real

### Sin Backend

Mejoras que puedes hacer sin backend:

- ✅ Exportar/Importar datos (JSON)
- ✅ Modo oscuro
- ✅ Múltiples negocios (LocalStorage separado)
- ✅ Más tipos de gráficos
- ✅ Impresión de tickets
- ✅ Calculadora de descuentos
- ✅ Historial de cambios
- ✅ Configuración de categorías personalizadas

---

## 🐛 Solución de Problemas

### El proyecto no inicia

```bash
# Elimina node_modules y reinstala
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Los datos no se guardan

- Verifica que el navegador permita LocalStorage
- Revisa la consola del navegador (F12) para errores

### Errores de Tailwind

- Asegúrate de que `tailwind.config.js` y `postcss.config.js` existan
- Reinicia el servidor de desarrollo

---

## 📝 Licencia

Este proyecto es de código abierto y está disponible bajo la licencia MIT.

---

## 👨‍💻 Autor

Proyecto creado para demostración de habilidades frontend.

### Portfolio
- 🌐 [Tu sitio web]
- 💼 [LinkedIn]
- 🐙 [GitHub]

---

## 🙏 Agradecimientos

- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Recharts](https://recharts.org/)
- [Lucide Icons](https://lucide.dev/)

---

## 📞 Contacto

¿Preguntas o sugerencias?

- 📧 Email: [tu-email@ejemplo.com]
- 💬 Issues: [GitHub Issues]

---

**⭐ Si te gustó este proyecto, dale una estrella en GitHub!**
