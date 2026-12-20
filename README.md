# Panel Rodríguez Zapata — Front

Aplicación web de un sistema de gestión para una empresa de transporte con volquetas: viajes, cobros, cartera, gastos y control de la flota.

La API está en [ApiPanelRodriguezZapata](https://github.com/wyJulian/ApiPanelRodriguezZapata).

## Qué incluye

- **Operación:** viajes, camiones con su hoja de vida, clientes, obras y materiales.
- **Cobro:** relaciones por obra, facturas, cartera con abonos y estados de cuenta.
- **Gastos:** cuentas por pagar, gastos y mantenimientos.
- **Análisis:** panel de inicio, resultados mensuales, calendario y alertas.
- **Administración:** usuarios, roles y permisos por página; confirmación de correo y recuperación de clave.

## Tecnologías

Angular 22 · TypeScript · componentes standalone y signals · RxJS · CSS

## Estructura

```
src/app/
  core/       Sesión, cliente HTTP, diálogos, notificaciones y cálculo del valor de un viaje
  entities/   Tipos de cada entidad
  services/   Servicios que llaman a la API
  layout/     Estructura general de la aplicación
  pages/      Una carpeta por pantalla
  shared/     Componentes reutilizables
```

## Cómo correrlo

Requisitos: Node.js y la API corriendo en `http://localhost:5137`.

```powershell
npm install
npm start
```

Abre `http://localhost:4200`. En desarrollo el front llama a la API en el puerto 5137; en producción usa la ruta `/api` del mismo sitio, porque la API sirve el front compilado.

## Compilar

```powershell
npm run build
```

El resultado queda en `dist/`.

## Estado

Está en uso en producción para una empresa real. Los datos del cliente no forman parte del repositorio.
