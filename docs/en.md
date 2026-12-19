# Queensland Bushfire Alert

Nearby Queensland bushfire alerts: number of alerts and details

## Configuration

Fill in the latitude and longitude of the place to watch, the radius in km (default 20), the minimum warning level (Advice, Watch and Act, Emergency Warning) and the refresh interval. No account and no API key: the integration reads the public QFES bushfire alerts feed (cloud). The **Test the alerts feed** button checks the connection.

## Devices

The **Queensland bushfire alerts** device has three sensors: _Nearby alerts_ (count), _Nearest alert distance_ (km) and _Alert details_ (text summary of the closest alerts).

## Scenes and dashboards

- **Trigger** _New bushfire alert nearby_: fires when an alert enters your radius (alerts already present at startup do not fire). Filter by warning level; variables: `title`, `warning_level`, `distance_km`.
- **Action** _Refresh bushfire alerts_: reads the feed now; outputs `count` and `nearest_km` (-1 if none).
- **Widget** _Bushfire alerts_: live count and distance, the nearest alerts and a refresh button.

## Limits

The service covers Queensland, Australia only. This integration is informational: always follow official instructions from QFES and call 000 in an emergency.

Issues: [GitHub](https://github.com/gboulvin/gladys-queensland-bushfire-alert/issues) · [Gladys community](https://community.gladysassistant.com)
