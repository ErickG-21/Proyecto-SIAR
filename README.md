# 🍔 SIAR - Sistema Integral de Administración para Restaurantes

Repositorio oficial para la documentación y entregas del proyecto **SIAR (Sistema Integral de Administración para Restaurantes)**, desarrollado para la asignatura de Ingeniería de Software.

---

## 📋 Descripción del Proyecto
SIAR es una solución tecnológica diseñada para optimizar los procesos operativos y de gestión dentro de un restaurante. El sistema centraliza el control de inventarios, la administración del menú, la gestión de pedidos de los clientes y la coordinación entre roles clave como administradores y meseros.

## Estado de implementación

- Usuarios: registro, edición, activación, eliminación y roles Administrador, Cajero, Mesero y Cocinero.
- Acceso: contraseñas con scrypt, sesión firmada en cookie HttpOnly, autorización por rol y restablecimiento con enlace de un solo uso.
- Menú: creación, edición, eliminación, categorías y disponibilidad.
- Pedidos: varios productos por pedido, edición mientras está pendiente, flujo de cocina y transiciones por rol.
- Facturación: estrategia tributaria configurable (IVA colombiano del 19 % por defecto), descuentos, pagos y cambio.
- Reservas: registro, edición, consulta por fecha y prevención de doble reserva en una ventana de dos horas.
- Inventario: existencias de productos del menú e ingredientes/insumos independientes.
- Reportes: ventas, pedidos por estado, productos más vendidos y alertas de inventario.
- Patrones: Strategy para el cálculo de impuestos, State para el manejo de estados de autenticación, Observer para el historial y las notificaciones de cambios de pedidos, y Facade para simplificar el proceso de inicio de sesión.

## Ejecución local

1. Copia `.env.example` a `.env` y configura la base local, administrador y un `SESSION_SECRET` aleatorio de al menos 32 bytes.
2. Instala dependencias: `npm install`.
3. Aplica la base de datos: `npm run db:migrate`.
4. Crea el administrador si aún no existe: `npm run db:seed`. Las ejecuciones siguientes no reemplazan la contraseña guardada.
5. Ejecuta la aplicación: `npm run dev`.
6. Compila para producción: `npm run build`.

El correo de recuperación requiere configurar `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` y `APP_URL`. Si no están configurados, la pantalla informa que el servicio de correo no está disponible; no se devuelve una contraseña temporal en la respuesta.

### Permisos por rol

- **Administrador:** acceso completo y administración de usuarios/productos.
- **Mesero:** pedidos, envío a cocina, entrega y reservas.
- **Cajero:** consulta de pedidos, facturación y reportes.
- **Cocinero:** consulta de pedidos, preparación/listo e inventario.

La API valida los permisos en servidor; ocultar una sección en la interfaz no es el control de seguridad.

## Demo temporal en Render

El archivo `render.yaml` configura un servicio web de Next.js y una base de datos PostgreSQL en Ohio. Es una configuración de demostración, no de producción: los servicios gratuitos pueden dormir por inactividad y la base de datos PostgreSQL gratuita vence a los 30 días.

1. Sube a GitHub la rama `main`, incluyendo `render.yaml`.
2. En Render, crea un **Blueprint** y conecta el repositorio `ErickG-21/Proyecto-SIAR`.
3. Selecciona la rama `main` y confirma el Blueprint.
4. Configura `ADMIN_EMAIL` y `ADMIN_PASSWORD` en Render. `SESSION_SECRET` se genera en el Blueprint. Para habilitar recuperación de contraseña, configura también las variables `SMTP_*` indicadas arriba.
5. Espera a que termine el despliegue. Render aplicará las migraciones, creará el administrador si aún no existe y mostrará una URL `onrender.com`.
6. Comparte la URL y las credenciales por un canal privado.

La demo no debe utilizarse con datos reales. Antes de producción se requieren controles adicionales como limitación de intentos, política de copias de seguridad y pruebas de seguridad/aceptación.

---

## 📁 Estructura del Repositorio

El proyecto está organizado de la siguiente manera:

```text
Proyecto_SIAR/
│
├── docs/                      # Carpeta que contiene la documentación oficial
│   └── SIAR_Documentacion.pdf # Documento completo del Primer Corte
│
└── README.md                  # Archivo de descripción general del repositorio
