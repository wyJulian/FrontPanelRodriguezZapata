# Panel Rodríguez Zapata — Front (Angular)

## Cómo correrlo
La API vive en otro repositorio: `C:\Users\matia\source\repos\ApiPanelRodriguezZapata`.

1. **Base de datos:** ejecuta `Database/01_CrearBaseDeDatos.sql` (carpeta de la API) en SQL Server LocalDB.
2. **Clave del token (una vez):** desde `ApiPanelRodriguezZapata/`
   `dotnet user-secrets set "Jwt:Key" "<texto aleatorio de 32 caracteres o más>"`
3. **Primera cuenta de administrador (una vez):** `dotnet run -- --create-user <correo> "<nombres>" "<apellidos>" admin` (pide la contraseña sin mostrarla).
   Las demás personas pueden crear su cuenta en `/registro` (rol Contabilidad) mientras `Auth:AllowRegistration` sea `true` (solo en desarrollo; en `appsettings.json` viene en `false`).
4. **API:** `dotnet run --launch-profile http` → `http://localhost:5137`
5. **Front:** en esta carpeta `npm install` (solo la primera vez) y `npm start` → `http://localhost:4200`
   (llama directo a la API en `src/environments/environment.development.ts`, por eso el origen del front debe estar en `Cors:Origins` de la API; en producción se usa `src/environments/environment.ts`).

## Dónde va cada cosa
```
src/app/
  core/       Lo que se escribe una vez: sesión (auth.store), interceptor, guards, manejo de errores
  entities/   Modelos (interfaces) que reflejan los DTO del back — SIN lógica, SIN HTTP
  services/   Solo llamadas a la API, una clase por recurso — SIN pantallas
  pages/      Una carpeta por pantalla — usan services y entities, nunca HttpClient directo
  layout/     Marco con menú lateral (menu.ts define las opciones)
  shared/     Piezas visuales reutilizables (ui/)
```
Regla: **pages → services → API**. Las páginas no conocen URLs; los services no conocen pantallas.
Las reglas de negocio (estados, saldos, alertas) las calcula el back; el front solo las muestra.

## Cómo agregar una entidad con CRUD estándar (ejemplo: Obra → `Worksite`)
1. `entities/worksite/worksite.ts` → `Worksite` (igual al DTO) y `WorksiteInput`.
2. `services/worksite.api.ts` →
   ```ts
   @Injectable({ providedIn: 'root' })
   export class WorksiteApi extends CrudApi<Worksite, WorksiteInput> {
     protected readonly resource = 'Worksite';
   }
   ```
   Ya tiene `getAll({ clientId })`, `getById`, `create`, `update`, `delete`. Ver `client.api.ts`.
3. `pages/worksites/worksites-page.ts` (+ `.html`) usando `WorksiteApi`.
4. Ruta en `app.routes.ts` (dentro de `children`) y `ready: true` en `layout/menu.ts`.

## Cómo agregar un endpoint que no es CRUD
Crea un service propio (como `auth.api.ts` o `users.api.ts`) con un método por endpoint.

## Permisos
- Toda ruta bajo el marco exige sesión (`authGuard`). Una ruta solo para el administrador suma `canActivate: [roleGuard('admin')]`.
- El token dura **15 minutos** y no se renueva: al vencer, la sesión se cierra sola y el login lo avisa. Si la API responde 401, el interceptor hace lo mismo.
- La API revisa cada petición (cuenta activa y sesión no cerrada), así que ocultar un botón en el front no es una protección: la protección real está en el back.

## Pendiente
- Pantallas del menú marcadas "Pronto".
- Los mensajes de validación de la API están en inglés; el front los muestra tal cual.
- Pruebas automáticas (el proyecto se creó sin archivos `.spec`).
