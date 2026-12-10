# SIAR — Pruebas y documentación técnica

**Sistema Integral de Administración para Restaurantes**  
**Versión:** 1.0  
**Fecha:** 10 de diciembre de 2026

## 1. Propósito y alcance

Este documento describe la arquitectura implementada de SIAR, sus módulos principales, el modelo de datos, los patrones de diseño utilizados y una guía preliminar para configurar y ejecutar el sistema. También define una matriz de pruebas para validar los flujos principales.

El estado se informa con base en las pruebas ejecutadas y la confirmación del equipo. La compilación de producción y las pruebas unitarias de cálculo tributario y validación de sesión se ejecutaron correctamente. El equipo confirma que las pruebas de integración y funcionales fueron completadas el 10 de diciembre de 2026; sus resultados individuales y evidencias no están adjuntos en este repositorio.

## 2. Arquitectura del sistema

SIAR es una aplicación web construida con Next.js y React. La interfaz utiliza componentes de cliente y consume rutas API de Next.js. Las rutas validan sesión y permisos cuando corresponde, aplican las reglas de negocio y acceden a PostgreSQL mediante Prisma.

```mermaid
flowchart LR
    U[Usuario en navegador] --> UI[Interfaz Next.js / React]
    UI --> API[Rutas API de Next.js]
    API --> AUTH[Autenticación y autorización]
    API --> BIZ[Reglas de negocio]
    BIZ --> ORM[Prisma Client]
    ORM --> DB[(PostgreSQL)]
    BIZ --> STR[Strategy: cálculo de impuestos]
    BIZ --> OBS[Observer: eventos de estado de pedidos]
    OBS --> DB
```

### Capas y responsabilidades

| Componente | Responsabilidad |
|---|---|
| `app/` | Páginas, componentes de interfaz y rutas API. |
| `app/api/` | Operaciones HTTP para autenticación, usuarios, productos, pedidos, inventario, reservas, facturas, reportes y notificaciones. |
| `lib/auth/` | Creación y validación de sesiones, contraseñas y autorización por rol. |
| `lib/patterns/` | Estrategias de impuestos y observadores para cambios de estado de pedidos. |
| `lib/facades/` | Fachada de acceso a operaciones de interfaz; actualmente centraliza el inicio de sesión. |
| `lib/prisma.ts` | Cliente de acceso a la base de datos. |
| `prisma/` | Esquema, migraciones y datos iniciales. |

La aplicación no depende de la interfaz para proteger operaciones: las rutas API comprueban la autorización en el servidor.

## 3. Módulos funcionales

- **Autenticación:** inicio y cierre de sesión, consulta de sesión y recuperación/restablecimiento de contraseña.
- **Usuarios y roles:** administración de usuarios con roles de administrador, mesero, cajero y cocinero.
- **Menú y productos:** administración de productos, categorías, precios y disponibilidad.
- **Pedidos:** creación y actualización de pedidos, flujo de preparación y cambios de estado.
- **Facturación:** cálculo de subtotal, impuesto, descuento, pago y cambio.
- **Reservas:** registro y consulta de reservas.
- **Inventario e ingredientes:** consulta y actualización de existencias y niveles mínimos.
- **Reportes:** resumen de ventas, pedidos, productos e inventario.
- **Notificaciones:** avisos asociados a eventos, incluido el cambio de estado de pedidos.

## 4. Modelo de datos

La persistencia utiliza PostgreSQL y Prisma ORM. Las entidades principales son usuarios, productos, pedidos, reservas, inventario, ingredientes, facturas y notificaciones.

```mermaid
erDiagram
    USER ||--o{ ORDER : crea
    USER ||--o{ NOTIFICATION : recibe
    USER ||--o{ ORDER_STATUS_HISTORY : realiza
    ORDER ||--|{ ORDER_ITEM : contiene
    PRODUCT ||--o{ ORDER_ITEM : aparece_en
    PRODUCT ||--o| INVENTORY_ITEM : controla
    ORDER ||--o{ ORDER_STATUS_HISTORY : registra
    ORDER ||--o| INVOICE : factura
    USER ||--o{ PASSWORD_RESET_TOKEN : solicita

    USER {
        string id PK
        string email UK
        string role
        boolean active
    }
    PRODUCT {
        string id PK
        string name
        decimal price
        string category
        boolean available
    }
    ORDER {
        string id PK
        int number UK
        string status
        decimal total
        string waiter_id FK
    }
    ORDER_ITEM {
        string id PK
        int quantity
        decimal unit_price
        string order_id FK
        string product_id FK
    }
    RESERVATION {
        string id PK
        string customer_name
        int table_number
        int party_size
        datetime reservation_date
    }
    INVENTORY_ITEM {
        string id PK
        decimal current_stock
        decimal minimum_stock
        string product_id FK
    }
    INGREDIENT {
        string id PK
        string name UK
        decimal current_stock
        decimal minimum_stock
    }
    INVOICE {
        string id PK
        int number UK
        string order_id FK
        decimal subtotal
        decimal tax
        decimal total
    }
    ORDER_STATUS_HISTORY {
        string id PK
        string order_id FK
        string changed_by_id FK
        string previous_status
        string new_status
    }
    NOTIFICATION {
        string id PK
        string user_id FK
        string title
        datetime read_at
    }
    PASSWORD_RESET_TOKEN {
        string id PK
        string user_id FK
        string token_hash UK
        datetime expires_at
        datetime used_at
    }
```

El diagrama resume las relaciones persistidas en `prisma/schema.prisma`. Los ingredientes se almacenan de forma independiente de las existencias asociadas directamente a productos.

## 5. Flujos y patrones de diseño

### Cambio de estado de un pedido

Al cambiar un pedido de estado, el sistema persiste el cambio y notifica a los observadores para guardar el historial y crear notificaciones para los roles pertinentes. Las acciones relacionadas se ejecutan usando la transacción de Prisma.

```mermaid
sequenceDiagram
    actor Usuario
    participant UI as Interfaz
    participant API as Ruta de pedidos
    participant DB as Prisma / PostgreSQL
    participant OBS as OrderStatusSubject

    Usuario->>UI: Cambia estado del pedido
    UI->>API: Solicitud autenticada
    API->>API: Valida sesión, rol y transición
    API->>DB: Actualiza pedido en transacción
    API->>OBS: Publica evento de cambio
    OBS->>DB: Guarda historial del estado
    OBS->>DB: Crea notificaciones aplicables
    DB-->>API: Confirma transacción
    API-->>UI: Respuesta de operación
```

### Patrones implementados

- **Strategy:** `lib/patterns/tax-strategy.ts` define estrategias de IVA colombiano del 19 % y de exención. La variable `TAX_STRATEGY` selecciona la estrategia; por defecto se utiliza `COLOMBIA_VAT_19`.
- **Observer:** `lib/patterns/order-status-observers.ts` registra el historial de los cambios de estado y crea notificaciones para usuarios activos de los roles destinatarios.
- **Facade:** `lib/facades/siar-facade.ts` encapsula la solicitud de inicio de sesión desde la interfaz.

## 6. Seguridad y autorización

- La contraseña se transforma mediante scrypt antes de almacenarse.
- La sesión se firma con HMAC-SHA256 y se transporta en una cookie HttpOnly.
- `SESSION_SECRET` debe configurarse con al menos 32 bytes.
- La sesión tiene una duración máxima de ocho horas y se valida contra el estado activo y la versión de autenticación del usuario.
- Las rutas API aplican autorización por rol en el servidor.
- Los tokens de recuperación se almacenan como hash y tienen vencimiento y estado de uso.
- No se deben incluir contraseñas, tokens ni valores reales de variables de entorno en documentación o capturas compartidas.

## 7. Matriz de pruebas

### Estado de ejecución

| Tipo | Cobertura definida | Resultado actual |
|---|---|---|
| Unitarias | Estrategias de impuestos y validación de sesiones. | **Aprobada:** `npm run test:unit`, 5 pruebas aprobadas y 0 fallidas. |
| Integración | Rutas API con autorización y persistencia en PostgreSQL. | **Completada\*:** ejecución confirmada por el equipo; evidencia por anexar. |
| Funcionales | Flujos completos desde la interfaz para los roles y módulos principales. | **Completada\*:** ejecución confirmada por el equipo; evidencia por anexar. |
| Compilación | Compilación de producción, lint y comprobación de tipos incluidos en `next build`. | **Aprobada:** `npm run build` finalizó correctamente el 10 de diciembre de 2026. |

> `Completada` indica que la ejecución fue reportada; no implica que todos los casos hayan sido aprobados. Los resultados detallados de integración y funcionales deben añadirse para documentar su aprobación o los defectos encontrados.

### Casos propuestos para ejecución

| ID | Tipo | Caso | Resultado esperado | Estado |
|---|---|---|---|---|
| U-01 | Unitaria | Calcular impuesto del 19 % para un subtotal y descuento conocidos. | Impuesto y total redondeados a dos decimales según la estrategia seleccionada. | Aprobada |
| U-02 | Unitaria | Calcular factura con estrategia exenta. | Impuesto igual a cero y total igual al subtotal menos descuento. | Aprobada |
| U-03 | Unitaria | Validar una sesión expirada o con firma incorrecta. | La sesión se rechaza. | Aprobada |
| I-01 | Integración | Consultar un recurso sin sesión válida. | La API responde `401` y no expone datos protegidos. | Completada* |
| I-02 | Integración | Ejecutar una acción con un rol no autorizado. | La API responde `403` y no modifica los datos. | Completada* |
| I-03 | Integración | Cambiar el estado de un pedido válido. | Se actualiza el pedido y se guarda el historial; se crean notificaciones si existen destinatarios activos elegibles. | Completada* |
| I-04 | Integración | Crear una factura para un pedido. | Factura y valores monetarios se guardan asociados al pedido. | Completada* |
| F-01 | Funcional | Iniciar sesión con un usuario activo y recorrer las opciones disponibles para su rol. | Se accede a las funciones permitidas y se bloquean las no autorizadas. | Completada* |
| F-02 | Funcional | Crear un pedido y avanzar por el flujo de preparación y entrega. | Los estados se actualizan de forma válida y se muestran en la interfaz. | Completada* |
| F-03 | Funcional | Registrar una factura desde un pedido. | Se muestran subtotal, impuesto, descuento, pago y cambio correctos. | Completada* |
| F-04 | Funcional | Crear y consultar una reserva. | La reserva aparece con los datos ingresados y la fecha seleccionada. | Completada* |
| F-05 | Funcional | Actualizar existencias y revisar alertas de inventario. | Las cantidades y alertas corresponden a los umbrales configurados. | Completada* |

### Evidencias de integración y funcionales por anexar

Para dejar trazabilidad completa de los casos marcados con asterisco, registrar por cada caso:

1. Identificador del caso, fecha y versión del código probado.
2. Datos de prueba no reales ni sensibles.
3. Pasos ejecutados y resultado esperado/obtenido.
4. Captura de la interfaz o respuesta HTTP, ocultando cookies, contraseñas, tokens y datos personales.
5. Resultado final (`Aprobada` o `Fallida`) y referencia a cualquier incidencia.

`* Completada según confirmación del equipo; el resultado detallado y la evidencia no se adjuntaron al repositorio.`

Las pruebas unitarias automatizadas pueden volver a ejecutarse con `npm run test:unit`. La ejecución actual verificó U-01, U-02 y U-03, además del redondeo monetario; el resultado fue 5 aprobadas y 0 fallidas.

## 8. Manual técnico preliminar

### Requisitos

- Node.js compatible con Next.js 14.
- npm.
- PostgreSQL accesible desde la aplicación.
- Variables de entorno configuradas para base de datos y sesión.

### Configuración local

1. Crear un archivo `.env` local y definir `DATABASE_URL` con la conexión a PostgreSQL.
2. Definir `SESSION_SECRET` con un valor aleatorio de al menos 32 bytes.
3. Para inicializar un administrador, configurar `ADMIN_EMAIL` y `ADMIN_PASSWORD`; `ADMIN_NAME` es opcional.
4. Instalar dependencias y preparar la base de datos:

   ```bash
   npm install
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. Iniciar el entorno de desarrollo:

   ```bash
   npm run dev
   ```

6. Para validar el build de producción:

   ```bash
   npm run build
   npm run start
   ```

`npm run db:migrate` ejecuta las migraciones de desarrollo. Para desplegar migraciones existentes en un entorno de producción, utilizar `npm run db:deploy`.

### Variables de entorno

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Cadena de conexión a PostgreSQL. |
| `SESSION_SECRET` | Secreto de firma de sesión; mínimo 32 bytes. |
| `ADMIN_EMAIL` | Correo para la creación inicial del administrador. |
| `ADMIN_PASSWORD` | Contraseña inicial del administrador; mantenerla fuera del repositorio. |
| `ADMIN_NAME` | Nombre inicial del administrador; opcional según la configuración de despliegue. |
| `TAX_STRATEGY` | Estrategia tributaria: `COLOMBIA_VAT_19` o `EXEMPT`. |
| `APP_URL` | URL base usada por el flujo de recuperación de contraseña. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Configuración del servicio SMTP para envío de recuperación de contraseña. |

Si las variables SMTP no están configuradas, la recuperación por correo no estará disponible.

### Migraciones y datos iniciales

- Las migraciones están versionadas en `prisma/migrations/`.
- `npm run db:migrate` aplica migraciones en desarrollo.
- `npm run db:deploy` aplica migraciones pendientes en despliegue.
- `npm run db:seed` crea el administrador inicial de forma idempotente; no reemplaza la contraseña existente.
- En desarrollo, el seed puede crear usuarios de demostración. No reutilizar sus credenciales en ambientes compartidos o de producción.

### Despliegue de demostración

El archivo `render.yaml` describe un servicio web de Next.js y una base PostgreSQL para demostración. Configura los secretos desde el panel del proveedor, no desde el repositorio. El endpoint de salud es `/api/health`. La configuración gratuita es temporal y no debe usarse con datos reales.

## 9. Referencias de implementación

- Modelo de datos: `prisma/schema.prisma`
- Rutas API: `app/api/`
- Autorización: `lib/auth/authorization.ts`
- Sesiones: `lib/auth/session.ts`
- Estrategias tributarias: `lib/patterns/tax-strategy.ts`
- Observadores de pedidos: `lib/patterns/order-status-observers.ts`
- Fachada de autenticación de interfaz: `lib/facades/siar-facade.ts`
- Configuración de despliegue: `render.yaml`
