# Queensland Bushfire Alert

Alertas de incendios forestales de Queensland cercanas: número y detalles

## Configuración

Indique la latitud y la longitud del lugar a vigilar, el radio en km (20 por defecto), el nivel de alerta mínimo (Aviso, Vigilar y actuar, Alerta de emergencia) y el intervalo de actualización. Sin cuenta ni clave de API: la integración lee el feed público de alertas de incendios del QFES (nube). El botón **Probar el feed de alertas** comprueba la conexión.

## Dispositivos

El dispositivo **Queensland bushfire alerts** tiene tres sensores: _Nearby alerts_ (número), _Nearest alert distance_ (km) y _Alert details_ (resumen en texto de las alertas más cercanas).

## Escenas y paneles

- **Disparador** _Nueva alerta de incendio cercana_: se activa cuando una alerta entra en su radio (las alertas presentes al arrancar no lo activan). Filtro por nivel; variables: `title`, `warning_level`, `distance_km`.
- **Acción** _Actualizar alertas de incendios_: lee el feed ahora; salidas `count` y `nearest_km` (-1 si ninguna).
- **Widget** _Alertas de incendios_: número y distancia en directo, las alertas más cercanas y un botón de actualizar.

## Límites

El servicio solo cubre Queensland (Australia). La integración es informativa: siga siempre las instrucciones oficiales del QFES y llame al 000 en caso de emergencia.

Issues: [GitHub](https://github.com/gboulvin/gladys-queensland-bushfire-alert/issues) · [Gladys community](https://community.gladysassistant.com)
