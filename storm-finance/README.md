# Storm Finance ⚡

Panel de finanzas personales que usa Google Sheets como base de datos. Sin backend, sin costos.

## Características

- 📊 **Dashboard** — Resumen visual con gráficos de tendencias, gastos por categoría y presupuesto vs real
- 💸 **Transacciones** — Registro de ingresos y gastos con categorías, búsqueda y filtros
- 💰 **Presupuestos** — Límites de gasto por categoría con barras de progreso
- 🏦 **Deudas** — Seguimiento de préstamos, cuotas y pagos
- 📈 **Inversiones** — Portafolio con rendimientos y ganancias/pérdidas
- 🎯 **Metas de Ahorro** — Objetivos con progreso y prioridades
- 🔐 **Google OAuth** — Solo tú accedes a tus datos
- 📱 **Responsive** — Funciona en escritorio y móvil

## Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Estilos**: Tailwind CSS v4
- **Gráficos**: Recharts
- **Íconos**: Lucide React
- **Base de datos**: Google Sheets API v4
- **Auth**: Google OAuth 2.0

## Estructura del Proyecto

```
src/
├── components/
│   ├── auth/         → LoginPage
│   ├── layout/       → Sidebar
│   ├── pages/        → Dashboard, Transactions, Budgets, Debts, Investments, Savings
│   └── ui/           → Modal, StatCard, Spinner, EmptyState
├── config/           → Configuración de Google Sheets
├── context/          → AppContext (estado global + auth)
├── services/         → Servicio de Google Sheets API
├── types/            → Tipos TypeScript
├── utils/            → Helpers (formateo, fechas)
├── App.tsx           → Componente raíz
└── main.tsx          → Entry point
```

## Estructura de la Google Sheet

La app crea automáticamente estas pestañas:

|     Pestaña     |            Contenido            |
|-----------------|---------------------------------|
|  Transacciones  |        Ingresos y gastos        |
|   Presupuestos  | Límites mensuales por categoría |
|     Deudas      |     Préstamos y obligaciones    |
|   Inversiones   |    Portafolio de inversiones    |
| Metas de Ahorro |       Objetivos de ahorro       |
|    Categorías   |   Categorías de ingreso/gasto   |


## Licencia

Uso personal.
