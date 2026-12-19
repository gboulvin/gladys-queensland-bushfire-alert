# Queensland Bushfire Alert

Buschfeuer-Warnungen in Queensland in Ihrer Nähe: Anzahl und Details

## Konfiguration

Geben Sie Breiten- und Längengrad des überwachten Ortes, den Radius in km (Standard 20), die minimale Warnstufe (Hinweis, Beobachten und handeln, Notfallwarnung) und das Aktualisierungsintervall an. Kein Konto und kein API-Schlüssel: Die Integration liest den öffentlichen Buschfeuer-Feed des QFES (Cloud). Die Schaltfläche **Alarm-Feed testen** prüft die Verbindung.

## Geräte

Das Gerät **Queensland bushfire alerts** hat drei Sensoren: _Nearby alerts_ (Anzahl), _Nearest alert distance_ (km) und _Alert details_ (Textzusammenfassung der nächsten Warnungen).

## Szenen und Dashboards

- **Auslöser** _Neue Buschfeuer-Warnung in der Nähe_: wird ausgelöst, wenn eine Warnung in Ihren Radius gelangt (beim Start vorhandene Warnungen lösen nichts aus). Filter nach Warnstufe; Variablen: `title`, `warning_level`, `distance_km`.
- **Aktion** _Buschfeuer-Warnungen aktualisieren_: liest den Feed sofort; Ausgaben `count` und `nearest_km` (-1 wenn keine).
- **Widget** _Buschfeuer-Warnungen_: Anzahl und Entfernung live, die nächsten Warnungen und eine Aktualisieren-Taste.

## Grenzen

Der Dienst deckt nur Queensland (Australien) ab. Die Integration dient nur der Information: Befolgen Sie stets die Anweisungen des QFES und wählen Sie im Notfall 000.

Issues: [GitHub](https://github.com/gboulvin/gladys-queensland-bushfire-alert/issues) · [Gladys community](https://community.gladysassistant.com)
