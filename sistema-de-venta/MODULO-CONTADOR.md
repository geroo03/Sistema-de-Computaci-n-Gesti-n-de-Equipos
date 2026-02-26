# 📊 Módulo Contador - VentaFácil

## 🎯 Descripción

El **Módulo Contador** es una vista de solo lectura diseñada para que un contador o administrador pueda analizar la información financiera del negocio de manera clara y profesional.

> **⚠️ IMPORTANTE:** Este módulo es solo informativo y no reemplaza sistemas contables oficiales certificados. Siempre consultá con un contador profesional matriculado para cuestiones fiscales y legales.

---

## 🌟 Características Principales

### 1️⃣ **Dashboard Contable**

Muestra las métricas más importantes del período seleccionado:

- 💰 **Total Vendido**: Suma de todos los ingresos
- 🧾 **Cantidad de Ventas**: Número de transacciones realizadas
- 📊 **Ticket Promedio**: Valor medio por venta (Total ÷ Cantidad)

### 2️⃣ **Sistema de Filtros**

Permite analizar la información en diferentes períodos:

- **Por Día**: Ver las ventas de un día específico
- **Por Mes**: Analizar un mes completo
- **Rango Personalizado**: Seleccionar un período específico (ej: del 1 al 15 de enero)

### 3️⃣ **Gráfico de Evolución**

Visualización interactiva con gráfico de barras que muestra:
- Ventas diarias del período
- Tendencias de ventas
- Picos y valles en el flujo de ingresos

### 4️⃣ **Resumen por Método de Pago**

Tabla detallada que desglosa:

| Método de Pago | Cantidad | Total | % del Total |
|----------------|----------|-------|-------------|
| 💵 Efectivo | X ventas | $X,XXX | XX% |
| 💳 Tarjeta de Débito | X ventas | $X,XXX | XX% |
| 💳 Tarjeta de Crédito | X ventas | $X,XXX | XX% |
| 🏦 Transferencia | X ventas | $X,XXX | XX% |

**Utilidad**: Permite identificar qué medios de pago son más utilizados y cuánto representan del total.

### 5️⃣ **Notas Contables**

- Campo de texto para agregar observaciones del período
- Se guardan automáticamente en LocalStorage
- Cada período tiene sus propias notas independientes
- Útil para recordar promociones, ajustes o eventos especiales

**Ejemplo de uso:**
```
"Descuento del 20% aplicado en todas las ventas por promoción de fin de mes.
Se registraron 3 devoluciones que fueron procesadas manualmente."
```

### 6️⃣ **Reporte PDF Contable**

Genera un documento PDF profesional que incluye:

📄 **Contenido del PDF:**
- Encabezado con nombre del negocio
- Período analizado
- Disclaimer legal
- Resumen ejecutivo (Total vendido, cantidad de ventas, ticket promedio)
- Tabla detallada por método de pago
- Notas contables del período
- Fecha de generación

**Formato del archivo**: `reporte-contable-[periodo]-[timestamp].pdf`

---

## 🛠️ Tecnologías Utilizadas

| Tecnología | Propósito |
|------------|-----------|
| **React** | Framework para la interfaz |
| **React Router** | Navegación y rutas protegidas |
| **Recharts** | Gráficos interactivos |
| **jsPDF** | Generación de PDFs |
| **Tailwind CSS** | Estilos y diseño responsive |
| **LocalStorage** | Persistencia de datos |

---

## 📁 Estructura de Archivos

```
src/
├── pages/
│   └── Contador.jsx          # Componente principal del módulo
├── utils/
│   └── pdfGenerator.js       # Función generateAccountingReport()
├── services/
│   └── storage.js            # Manejo de LocalStorage
└── App.jsx                   # Configuración de ruta /contador
```

---

## 🧠 Lógica de Cálculo Explicada

### 1. **Filtrado de Ventas**

```javascript
const getFilteredSales = () => {
  return sales.filter(sale => {
    const saleDate = new Date(sale.date);
    
    // Filtro por día: comparar fechas completas
    if (filterType === 'dia') {
      const filterDate = new Date(selectedDate);
      return saleDate.toDateString() === filterDate.toDateString();
    }
    
    // Filtro por mes: comparar año-mes (YYYY-MM)
    if (filterType === 'mes') {
      const saleMonth = saleDate.toISOString().slice(0, 7);
      return saleMonth === selectedMonth;
    }
    
    // Filtro por rango: verificar que esté entre las fechas
    if (filterType === 'rango' && dateFrom && dateTo) {
      const from = new Date(dateFrom);
      const to = new Date(dateTo);
      to.setHours(23, 59, 59); // Incluir todo el día final
      return saleDate >= from && saleDate <= to;
    }
    
    return true; // Sin filtro, mostrar todas
  });
};
```

**¿Qué hace?** Recorre todas las ventas y devuelve solo las que cumplen el criterio del filtro activo.

---

### 2. **Cálculo de Estadísticas**

```javascript
// Total de ingresos (suma de todas las ventas filtradas)
const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total, 0);

// Cantidad de ventas
const salesCount = filteredSales.length;

// Ticket promedio = Total ÷ Cantidad
const averageTicket = salesCount > 0 ? totalRevenue / salesCount : 0;
```

**¿Por qué es importante?**
- **totalRevenue**: Muestra cuánto dinero ingresó
- **salesCount**: Indica el volumen de operaciones
- **averageTicket**: Revela el valor promedio de cada venta (útil para estrategias de pricing)

---

### 3. **Resumen por Método de Pago**

```javascript
const getPaymentMethodSummary = () => {
  // Estructura inicial con todos los métodos en 0
  const summary = {
    efectivo: { label: '💵 Efectivo', count: 0, total: 0 },
    tarjeta_debito: { label: '💳 Tarjeta de Débito', count: 0, total: 0 },
    tarjeta_credito: { label: '💳 Tarjeta de Crédito', count: 0, total: 0 },
    transferencia: { label: '🏦 Transferencia', count: 0, total: 0 },
  };

  // Recorrer cada venta y acumular en el método correspondiente
  filteredSales.forEach(sale => {
    const method = sale.paymentMethod || 'efectivo';
    if (summary[method]) {
      summary[method].count++;           // Incrementar cantidad
      summary[method].total += sale.total; // Sumar monto
    }
  });

  return summary;
};
```

**¿Qué logramos?**
Un objeto que nos dice:
- ¿Cuántas ventas se hicieron con cada método?
- ¿Cuánto dinero se recaudó por cada método?
- ¿Qué porcentaje representa cada uno del total?

---

### 4. **Datos para el Gráfico**

```javascript
const getChartData = () => {
  const salesByDay = {}; // Objeto para agrupar por día
  
  // Agrupar ventas por día
  filteredSales.forEach(sale => {
    const day = new Date(sale.date).toLocaleDateString('es-AR', { 
      day: '2-digit', 
      month: '2-digit' 
    });
    
    if (!salesByDay[day]) {
      salesByDay[day] = 0; // Inicializar si no existe
    }
    salesByDay[day] += sale.total; // Sumar al total del día
  });

  // Convertir a array para Recharts
  return Object.entries(salesByDay).map(([day, total]) => ({
    dia: day,
    ventas: total,
  })).slice(-10); // Solo últimos 10 días
};
```

**Resultado**: Array con formato `[{ dia: "29/01", ventas: 15000 }, ...]` listo para el gráfico.

---

### 5. **Sistema de Notas**

```javascript
// Genera una clave única para cada período
const getPeriodKey = () => {
  if (filterType === 'dia') return `dia-${selectedDate}`;
  if (filterType === 'mes') return `mes-${selectedMonth}`;
  if (filterType === 'rango') return `rango-${dateFrom}-${dateTo}`;
  return 'general';
};

// Guardar notas en LocalStorage
const handleSaveNotes = () => {
  const periodKey = getPeriodKey();
  const updatedNotes = {
    ...savedNotes,
    [periodKey]: notes, // Asociar nota al período
  };
  
  saveData('accounting_notes', updatedNotes);
  setSavedNotes(updatedNotes);
  alert('✅ Notas guardadas correctamente');
};
```

**¿Cómo funciona?**
- Cada período tiene una clave única (ej: `mes-2026-01`)
- Las notas se guardan en un objeto: `{ "mes-2026-01": "texto de la nota" }`
- Al cambiar de período, se cargan las notas correspondientes automáticamente

---

## 📄 Generación del PDF

La función `generateAccountingReport()` en `pdfGenerator.js` sigue esta estructura:

```
┌─────────────────────────────────┐
│      REPORTE CONTABLE           │  ← Encabezado
│      Período: Mes enero 2026    │
│      Generado: 29/01/2026       │
├─────────────────────────────────┤
│  ⚠️ DISCLAIMER LEGAL            │  ← Advertencia
├─────────────────────────────────┤
│  📊 RESUMEN EJECUTIVO           │
│  Total Vendido: $XXX            │
│  Cantidad de Ventas: XX         │  ← Estadísticas
│  Ticket Promedio: $XXX          │
├─────────────────────────────────┤
│  💳 RESUMEN POR MEDIO DE PAGO   │
│  ┌──────────────────────────┐   │
│  │ Método | Cant | Total | % │  ← Tabla
│  └──────────────────────────┘   │
├─────────────────────────────────┤
│  📝 NOTAS CONTABLES             │
│  [Texto de las notas]           │  ← Observaciones
├─────────────────────────────────┤
│  Generado con VentaFácil        │  ← Pie de página
└─────────────────────────────────┘
```

---

## 🎨 Diseño de la Interfaz

### Paleta de Colores

- **Verde** (`green-600`): Total vendido (positivo, ingresos)
- **Azul** (`blue-600`): Cantidad de ventas (información)
- **Púrpura** (`purple-600`): Ticket promedio (métrica especial)
- **Amarillo** (`yellow-50`): Disclaimer de advertencia

### Componentes Reutilizables

| Componente | Uso |
|------------|-----|
| `<Card>` | Contenedor de secciones |
| `<Button>` | Acciones (volver, descargar) |
| `<Select>` | Selector de filtros |
| `<Input>` | Campos de fecha |

---

## 🚀 Cómo Usar el Módulo

### Paso 1: Acceso
1. Iniciar sesión en VentaFácil
2. Hacer clic en **"Contador"** en el menú lateral

### Paso 2: Seleccionar Período
1. Elegir tipo de filtro (Día / Mes / Rango)
2. Seleccionar la fecha o rango deseado
3. Las estadísticas se actualizan automáticamente

### Paso 3: Analizar Información
- Revisar las tarjetas de resumen
- Analizar el gráfico de evolución
- Examinar la tabla de medios de pago

### Paso 4: Agregar Notas (Opcional)
1. Escribir observaciones en el campo de notas
2. Hacer clic en "Guardar Notas"

### Paso 5: Descargar Reporte
1. Hacer clic en "Descargar Reporte PDF"
2. El archivo se descarga automáticamente
3. Revisar el PDF generado

---

## 💡 Casos de Uso

### 📌 Análisis Mensual
**Situación**: Necesitás ver cómo fue el mes de enero.

**Acciones**:
1. Filtro: "Por Mes"
2. Seleccionar: "enero 2026"
3. Revisar total vendido y ticket promedio
4. Descargar PDF para presentar al dueño

---

### 📌 Comparación de Días
**Situación**: Querés comparar ventas del sábado vs domingo.

**Acciones**:
1. Filtro: "Por Día"
2. Seleccionar sábado → anotar total
3. Seleccionar domingo → comparar
4. Identificar tendencias

---

### 📌 Cierre de Período
**Situación**: Fin de quincena, necesitás reporte del 1 al 15.

**Acciones**:
1. Filtro: "Rango Personalizado"
2. Desde: 01/01/2026
3. Hasta: 15/01/2026
4. Agregar nota: "Cierre quincenal"
5. Descargar PDF

---

## 🔒 Seguridad y Privacidad

- ✅ Ruta protegida: requiere autenticación
- ✅ Solo lectura: no modifica datos de ventas
- ✅ Datos locales: toda la información está en LocalStorage
- ✅ Sin backend: no se envían datos a servidores externos

---

## 🐛 Solución de Problemas

### Problema: "No hay datos para mostrar"
**Causa**: No hay ventas en el período seleccionado.
**Solución**: Cambiar el filtro o verificar que haya ventas registradas.

---

### Problema: Las notas no se guardan
**Causa**: No hiciste clic en "Guardar Notas".
**Solución**: Siempre hacer clic en el botón después de escribir.

---

### Problema: El PDF no se descarga
**Causa**: Error en jsPDF o datos incompletos.
**Solución**: Verificar que haya al menos una venta en el período.

---

## 📚 Para Desarrolladores

### Agregar un Nuevo Filtro

```javascript
// 1. Agregar estado
const [newFilter, setNewFilter] = useState('');

// 2. Agregar opción al select
const filterOptions = [
  // ... opciones existentes
  { value: 'semana', label: 'Por Semana' },
];

// 3. Modificar getFilteredSales()
if (filterType === 'semana') {
  // Lógica de filtrado por semana
}
```

---

### Agregar Nueva Métrica al Dashboard

```javascript
// 1. Calcular métrica
const newMetric = filteredSales.reduce((acc, sale) => {
  // Tu cálculo aquí
}, 0);

// 2. Agregar Card al JSX
<Card className="bg-gradient-to-br from-red-50 to-red-100">
  <h3 className="text-3xl font-bold">{newMetric}</h3>
</Card>
```

---

## 📞 Soporte

Si tenés dudas sobre cómo usar o modificar el módulo contador:

1. Revisá este README completo
2. Consultá los comentarios en `Contador.jsx`
3. Revisá la función `generateAccountingReport()` en `pdfGenerator.js`

---

## ✅ Checklist de Funcionalidades

- [x] Dashboard con 3 métricas principales
- [x] Filtros por día, mes y rango personalizado
- [x] Gráfico de evolución de ventas
- [x] Tabla de resumen por método de pago
- [x] Sistema de notas contables
- [x] Generación de PDF profesional
- [x] Diseño responsive
- [x] Disclaimer legal
- [x] Botón "Volver a ventas"
- [x] Código documentado con comentarios

---

## 📝 Notas Finales

Este módulo fue diseñado para:
- ✅ Ser **fácil de entender** para desarrolladores junior
- ✅ Ser **útil** para mostrar en portfolios
- ✅ Ser **extensible** para agregar nuevas funcionalidades
- ✅ Funcionar **sin backend** usando solo LocalStorage

**Recordá**: Este es un proyecto de demostración. Para uso profesional en producción, considerá integrar un backend real y una base de datos.

---

**Desarrollado con ❤️ para VentaFácil**
