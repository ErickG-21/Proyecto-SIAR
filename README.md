# 🍔 SIAR - Sistema Integral de Administración para Restaurantes

Repositorio oficial para la documentación y entregas del proyecto **SIAR (Sistema Integral de Administración para Restaurantes)**, desarrollado para la asignatura de Ingeniería de Software.

---

## 📋 Descripción del Proyecto
SIAR es una solución tecnológica diseñada para optimizar los procesos operativos y de gestión dentro de un restaurante. El sistema centraliza el control de inventarios, la administración del menú, la gestión de pedidos de los clientes y la coordinación entre roles clave como administradores y meseros.

## Estado de implementación

- Usuarios: registro, edición, activación, eliminación y roles Administrador, Cajero, Mesero y Cocinero.
- Acceso: inicio de sesión y recuperación con contraseña temporal.
- Menú: creación, edición, eliminación, categorías y disponibilidad.
- Pedidos: creación, detalle de productos, estados y cancelación.
- Facturación: impuestos del 19 %, descuentos, pagos, vuelto y cambio de estado a Facturado.
- Reservas: registro, consulta por fecha, disponibilidad básica y cancelación.
- Inventario: existencias, stock mínimo y alertas de reposición.
- Reportes: ventas, pedidos por estado, productos más vendidos y inventario bajo mínimo.

## Ejecución local

1. Configura `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_NAME` en `.env`.
2. Instala dependencias: `npm install`.
3. Aplica la base de datos: `npm run db:migrate`.
4. Ejecuta la aplicación: `npm run dev`.
5. Compila para producción: `npm run build`.

## Demo temporal en Render

El archivo `render.yaml` configura un servicio web de Next.js y una base de datos PostgreSQL en Ohio. Es una configuración de demostración, no de producción: los servicios gratuitos pueden dormir por inactividad y la base de datos PostgreSQL gratuita vence a los 30 días.

1. Sube a GitHub la rama `cronograma-profesional`, incluyendo `render.yaml`.
2. En Render, crea un **Blueprint** y conecta el repositorio `ErickG-21/Proyecto-SIAR`.
3. Selecciona la rama `cronograma-profesional` y confirma el Blueprint.
4. Cuando Render solicite variables privadas, configura `DEMO_GATE_USER` y `DEMO_GATE_PASSWORD` (la clave que pide el navegador) y `ADMIN_EMAIL` y `ADMIN_PASSWORD` (el usuario de SIAR). Usa valores propios; no reutilices las contraseñas de desarrollo.
5. Espera a que termine el despliegue. Render aplicará las migraciones, creará el usuario administrador inicial y mostrará una URL `onrender.com`.
6. Comparte con la profesora la URL, la clave de acceso del navegador y las credenciales de SIAR por un canal privado.

No uses esta demo para información real: la autenticación de la aplicación aún requiere endurecimiento antes de manejar datos reales.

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
