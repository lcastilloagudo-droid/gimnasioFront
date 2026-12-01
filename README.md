# FitZone Frontend

Cliente web de FitZone para socios, recepción y administración. La base utiliza Angular standalone, TypeScript, RxJS y Bootstrap. El catálogo de planes ya consulta la API de Spring Boot.

## Desarrollo local

1. Prepara la base PostgreSQL como se describe en `../gimnasio/docs/ajustes_modelo.md` y `../gimnasio/docs/datos_prueba.md`.
2. Arranca `../gimnasio` en el puerto 8082. El perfil normal requiere `DB_URL`, `DB_USER`, `DB_PASSWORD`, `DB_SCHEMA` y `JWT_SECRETO`. Configura también `FITZONE_CORS_ORIGENES=http://localhost:4200` en el proceso del backend.
3. En este repositorio, con Node.js 24, ejecuta `npm ci` y `npm start`.
4. Abre `http://localhost:4200`. La vista de planes consulta `GET http://localhost:8082/api/v1/planes`.

`npm run build` genera la compilación de producción. Esta usa `/api/v1` en el mismo origen. El servidor de producción debe dirigir ese prefijo a Spring Boot y servir `index.html` para las rutas de Angular. Ejecuta las pruebas con `npm test -- --watch=false`.

## Vistas y API

Las rutas de esta tabla sirven de mapa para la implementación. `/planes` ya está disponible. Las rutas de API se indican a partir de `/api/v1`.

| Vista | Rol | API |
| --- | --- | --- |
| `/planes` | Público | GET `/planes` |
| `/actividades` | Público y SOCIO para reservas | GET `/actividades?fecha=`, POST `/actividades/{id}/reservas` |
| `/login` y `/registro` | Público | POST `/auth/login`, POST `/auth/registro` |
| `/mi-ficha` y `/mis-cuotas` | SOCIO, datos propios | GET `/socios/{id}`, GET `/socios/{id}/cuotas` |
| `/recepcion/torno` | ADMIN, RECEPCION | POST `/accesos/entrada`, POST `/accesos/salida`, GET `/accesos/aforo` con refresco periódico |
| `/socios`, `/socios/nuevo` y `/socios/:id` | ADMIN, RECEPCION | GET y POST `/socios`, GET y PUT `/socios/{id}`, GET `/socios/{id}/cuotas`, POST `/socios/{id}/vinculacion` |
| `/cuotas` | ADMIN, RECEPCION | POST `/cuotas/pagar`, GET `/cuotas/pendientes?mes=&anio=` |
| `/admin/socios` | ADMIN | PATCH `/socios/{id}/estado` |
| `/admin/cuotas` | ADMIN | POST `/cuotas/generar?mes=&anio=` |
| `/admin/ingresos` | ADMIN | GET `/informes/ingresos?anio=` |

Los DTO y controladores de `../gimnasio/src/main/java/es/safareyes/gimnasio` son la referencia para los nombres de campos, parámetros y respuestas. La API actual devuelve los listados paginados de socios e historial de cuotas como páginas de Spring. El registro incorpora el código que genera recepción o administración en la vinculación del socio.

## Organización

- `src/app/pages` contiene las vistas del router y sus estados de carga, error y resultado.
- `src/app/services` centraliza las peticiones con `HttpClient`.
- `src/app/models` refleja el JSON de la API. Las clases de dominio se incorporarán conforme se implemente la lógica de cliente.
- `src/environments` configura la URL de la API. Los guards, el interceptor JWT y los componentes reutilizables se incorporarán con las vistas que los utilicen.
