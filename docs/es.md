# Zeekr / NIO / XPeng

Coches Zeekr, NIO y XPeng: batería, autonomía, carga, cierre y climatización en Gladys.

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas. Busque **Zeekr / NIO / XPeng**, pulse **Instalar** y espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e indique:

- **Marca**: Zeekr, NIO o XPeng.
- **URL de la pasarela**: la dirección HTTPS de la pasarela a la nube de vehículos. Los fabricantes no publican una API pública; la integración habla un pequeño contrato REST (`POST /login`, `GET /vehicles`, `GET /vehicles/{id}/status`, `POST /vehicles/{id}/commands/{lock|unlock|climate_on|climate_off}`) que la pasarela debe ofrecer.
- **Cuenta** y **Contraseña** de la app del fabricante. La contraseña se queda en Gladys y nunca se registra.
- **Umbral de batería baja** e **Intervalo de actualización** (mínimo un minuto).

**Probar la conexión** comprueba la cuenta. La integración funciona solo a través de la nube.

## Uso

Cada vehículo se convierte en un dispositivo: nivel de batería, autonomía estimada, cuentakilómetros, carga, enchufado, puerta abierta y dos órdenes: **Cerrado** y **Climatización**.

## Escenas y paneles

- Disparadores: **Batería baja** (variable `battery_level`) y **Carga modificada** (variables `state`, `battery_level`).
- Acciones de escena: **Actualizar un vehículo**, **Cerrar o abrir un vehículo**, **Controlar la climatización**.
- Widget **Vehículos**: batería y autonomía en directo, estado de carga y cierre, botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-zeekr-nio-xpeng/issues).
