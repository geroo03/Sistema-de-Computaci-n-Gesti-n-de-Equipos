# 🏗️ VENTAFÁCIL BACKEND - Arquitectura Completa

## 📋 Índice

1. [Arquitectura General](#arquitectura-general)
2. [Modelo de Datos](#modelo-de-datos)
3. [Estructura del Proyecto](#estructura-del-proyecto)
4. [Instalación](#instalación)
5. [Endpoints API](#endpoints-api)
6. [Autenticación y Autorización](#autenticación-y-autorización)
7. [Flujos de Trabajo](#flujos-de-trabajo)

---

## 🏗️ ARQUITECTURA GENERAL

### Stack Tecnológico

```
┌─────────────────────────────────────────┐
│         FRONTEND (Puerto 5173)          │
│              React + Vite               │
└──────────────┬──────────────────────────┘
               │ HTTP/JSON
               │ JWT Token
┌──────────────▼──────────────────────────┐
│         BACKEND (Puerto 3000)           │
│          Node.js + Express              │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │       Middlewares                │  │
│  │  • CORS                          │  │
│  │  • JWT Authentication            │  │
│  │  • Error Handler                 │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │          Routes                  │  │
│  │  /api/auth                       │  │
│  │  /api/products                   │  │
│  │  /api/sales                      │  │
│  │  /api/dashboard                  │  │
│  │  /api/accounting                 │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │       Controllers                │  │
│  └──────────────────────────────────┘  │
│                                         │
│  ┌──────────────────────────────────┐  │
│  │        Prisma ORM                │  │
│  └──────────────────────────────────┘  │
└──────────────┬──────────────────────────┘
               │ SQL
┌──────────────▼──────────────────────────┐
│      DATABASE (Puerto 5432)             │
│           PostgreSQL                    │
└─────────────────────────────────────────┘
```

---

## 📊 MODELO DE DATOS

### Diagrama ER Simplificado

```
Business (Negocio)
    │
    ├──► Users (1:N)
    │      └── role: ADMIN | EMPLOYEE | ACCOUNTANT
    │
    ├──► Products (1:N)
    │
    ├──► Sales (1:N)
    │      ├── SaleItems (1:N)
    │      │      └── Product (N:1)
    │      └── payment_method: CASH | DEBIT | CREDIT | TRANSFER
    │
    └──► AccountingNotes (1:N)
```

### Entidades Principales

#### 1. **Business** (businesses)
Representa el negocio/comercio que usa el sistema.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| name | String | Nombre del negocio |
| phone | String | Teléfono (opcional) |
| address | String | Dirección (opcional) |

#### 2. **User** (users)
Usuarios del sistema con diferentes roles.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| email | String | Email (único) |
| password_hash | String | Contraseña hasheada con bcrypt |
| name | String | Nombre completo |
| role | Enum | ADMIN / EMPLOYEE / ACCOUNTANT |
| business_id | UUID | FK a Business |

#### 3. **Product** (products)
Productos del inventario.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| business_id | UUID | FK a Business |
| name | String | Nombre del producto |
| description | String | Descripción (opcional) |
| price | Decimal(10,2) | Precio unitario |
| stock | Int | Cantidad disponible |
| category | String | Categoría (opcional) |

#### 4. **Sale** (sales)
Ventas realizadas.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| business_id | UUID | FK a Business |
| user_id | UUID | FK a User (quien registró) |
| total | Decimal(10,2) | Total de la venta |
| payment_method | Enum | CASH / DEBIT_CARD / CREDIT_CARD / BANK_TRANSFER |
| notes | String | Observaciones (opcional) |
| created_at | DateTime | Fecha y hora de la venta |

#### 5. **SaleItem** (sale_items)
Detalle de productos en cada venta.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| sale_id | UUID | FK a Sale |
| product_id | UUID | FK a Product |
| quantity | Int | Cantidad vendida |
| unit_price | Decimal(10,2) | Precio al momento de la venta |
| subtotal | Decimal(10,2) | quantity * unit_price |

**¿Por qué guardamos `unit_price`?**
Porque el precio del producto puede cambiar con el tiempo, pero necesitamos mantener el precio histórico de cada venta.

#### 6. **AccountingNote** (accounting_notes)
Notas contables por período.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| business_id | UUID | FK a Business |
| user_id | UUID | FK a User (contador) |
| period_type | Enum | DAY / MONTH / RANGE |
| period_value | String | Ej: "2026-01" para mes |
| notes | Text | Observaciones |

---

## 📁 ESTRUCTURA DEL PROYECTO

```
backend/
├── prisma/
│   ├── schema.prisma          # Modelo de datos
│   ├── migrations/            # Migraciones de DB (generadas)
│   └── seed.js                # Datos iniciales de prueba
│
├── src/
│   ├── controllers/           # Lógica de negocio
│   │   ├── auth.controller.js
│   │   ├── product.controller.js
│   │   ├── sale.controller.js
│   │   ├── dashboard.controller.js
│   │   └── accounting.controller.js
│   │
│   ├── routes/                # Definición de rutas
│   │   ├── auth.routes.js
│   │   ├── product.routes.js
│   │   ├── sale.routes.js
│   │   ├── dashboard.routes.js
│   │   └── accounting.routes.js
│   │
│   ├── middlewares/           # Middlewares personalizados
│   │   ├── auth.middleware.js     # JWT + Autorización
│   │   └── validator.middleware.js # Validación de datos
│   │
│   ├── services/              # Lógica de negocio compleja
│   │   ├── auth.service.js
│   │   ├── sale.service.js
│   │   └── stats.service.js
│   │
│   └── utils/                 # Utilidades
│       ├── prisma.js          # Cliente de Prisma
│       └── jwt.js             # Helpers para JWT
│
├── .env                       # Variables de entorno
├── .gitignore
├── package.json
└── server.js                  # Punto de entrada
```

---

## 🚀 INSTALACIÓN

### Requisitos Previos

- Node.js >= 18.x
- PostgreSQL >= 14.x
- npm o pnpm

### Paso 1: Instalar dependencias

```bash
cd backend
npm install
```

### Paso 2: Configurar base de datos

1. Crear base de datos en PostgreSQL:
```sql
CREATE DATABASE ventafacil_db;
```

2. Configurar `.env`:
```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/ventafacil_db"
JWT_SECRET="tu_clave_secreta_aqui"
```

### Paso 3: Ejecutar migraciones

```bash
npm run prisma:migrate
```

Esto crea todas las tablas en la base de datos.

### Paso 4: Generar Prisma Client

```bash
npm run prisma:generate
```

### Paso 5: (Opcional) Cargar datos de prueba

```bash
npm run prisma:seed
```

### Paso 6: Iniciar servidor

```bash
# Desarrollo (con auto-reload)
npm run dev

# Producción
npm start
```

El servidor estará disponible en `http://localhost:3000`

---

## 📡 ENDPOINTS API

### Autenticación

#### `POST /api/auth/register`
Registrar un nuevo negocio y usuario admin.

**Body:**
```json
{
  "email": "admin@negocio.com",
  "password": "password123",
  "name": "Juan Pérez",
  "businessName": "Mi Tienda"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "uuid",
      "email": "admin@negocio.com",
      "name": "Juan Pérez",
      "role": "ADMIN"
    }
  }
}
```

#### `POST /api/auth/login`
Iniciar sesión.

**Body:**
```json
{
  "email": "admin@negocio.com",
  "password": "password123"
}
```

---

### Productos

#### `GET /api/products`
Listar productos del negocio.

**Headers:** `Authorization: Bearer {token}`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Laptop HP",
      "price": "45000.00",
      "stock": 10,
      "category": "Electrónica"
    }
  ]
}
```

#### `POST /api/products`
Crear producto (Solo ADMIN).

#### `PUT /api/products/:id`
Actualizar producto (Solo ADMIN).

#### `DELETE /api/products/:id`
Eliminar producto (Solo ADMIN).

---

### Ventas

#### `POST /api/sales`
Registrar venta (ADMIN y EMPLOYEE).

**Body:**
```json
{
  "items": [
    {
      "productId": "uuid",
      "quantity": 2
    }
  ],
  "paymentMethod": "CASH",
  "notes": "Cliente pagó en efectivo"
}
```

#### `GET /api/sales`
Listar ventas con filtros.

**Query params:**
- `startDate`: Fecha inicio (YYYY-MM-DD)
- `endDate`: Fecha fin
- `paymentMethod`: Filtrar por método de pago

---

### Dashboard

#### `GET /api/dashboard/stats`
Obtener estadísticas generales.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSales": 150,
    "totalRevenue": "450000.00",
    "averageTicket": "3000.00",
    "dailySales": 12,
    "dailyRevenue": "35000.00"
  }
}
```

---

### Contabilidad

#### `GET /api/accounting/report`
Generar reporte contable.

**Query params:**
- `periodType`: DAY | MONTH | RANGE
- `periodValue`: Valor del período

**Response:**
```json
{
  "success": true,
  "data": {
    "period": "Enero 2026",
    "totalRevenue": "850000.00",
    "salesCount": 42,
    "averageTicket": "20238.10",
    "paymentSummary": {
      "CASH": {"count": 15, "total": "285000.00"},
      "DEBIT_CARD": {"count": 12, "total": "240000.00"}
    }
  }
}
```

---

## 🔐 AUTENTICACIÓN Y AUTORIZACIÓN

### Flujo JWT

```
1. Usuario → POST /api/auth/login
            {email, password}

2. Backend → Valida credenciales con bcrypt
          → Genera JWT con payload: {userId, role}
          → Retorna token

3. Cliente → Guarda token (localStorage)
          → Incluye en cada request:
            Authorization: Bearer {token}

4. Backend → Middleware authenticateToken
          → Verifica firma del token
          → Extrae userId
          → Busca usuario en DB
          → Agrega req.user al request

5. Controller → Accede a req.user
             → Retorna datos del negocio del usuario
```

### Roles y Permisos

| Endpoint | ADMIN | EMPLOYEE | ACCOUNTANT |
|----------|-------|----------|------------|
| POST /products | ✅ | ❌ | ❌ |
| POST /sales | ✅ | ✅ | ❌ |
| GET /sales | ✅ | ✅ | ✅ |
| GET /accounting | ✅ | ❌ | ✅ |

---

## 🔄 FLUJOS DE TRABAJO

### Flujo de Registro de Venta

```
1. Frontend → Selecciona productos y cantidades
           → POST /api/sales

2. Backend → Valida JWT (middleware)
          → Verifica stock disponible
          → Crea registro en tabla "sales"
          → Crea registros en "sale_items"
          → Descuenta stock de productos (UPDATE)
          → Retorna venta creada

3. Frontend → Muestra confirmación
           → Opción de descargar PDF
```

### Flujo de Generación de Reporte

```
1. Frontend → Contador selecciona período
           → GET /api/accounting/report?periodType=MONTH&periodValue=2026-01

2. Backend → Valida JWT
          → Verifica rol ACCOUNTANT o ADMIN
          → Consulta ventas del período
          → Agrupa por método de pago
          → Calcula totales
          → Retorna datos procesados

3. Frontend → Genera PDF con jsPDF
           → Usuario descarga
```

---

## 🚀 DEPLOY

### Opciones Recomendadas

1. **Backend**: Railway.app o Render.com
2. **Base de Datos**: Supabase o Neon (PostgreSQL)
3. **Frontend**: Netlify

### Variables de Entorno (Producción)

```env
DATABASE_URL="postgresql://user:pass@host:5432/db"
JWT_SECRET="clave_super_secreta_produccion"
JWT_EXPIRES_IN="7d"
PORT=3000
NODE_ENV="production"
CORS_ORIGIN="https://tu-app.netlify.app"
```

---

## 📚 PRÓXIMOS PASOS

1. ✅ Instalar dependencias
2. ✅ Configurar base de datos
3. ✅ Ejecutar migraciones
4. ⏳ Crear controllers
5. ⏳ Crear routes
6. ⏳ Crear services
7. ⏳ Testing
8. ⏳ Deploy

---

**Desarrollado con ❤️ para VentaFácil**
