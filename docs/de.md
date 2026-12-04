# Zeekr / NIO / XPeng

Zeekr-, NIO- und XPeng-Autos: Akku, Reichweite, Laden, Verriegelung und Klima in Gladys.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen. Suchen Sie **Zeekr / NIO / XPeng**, klicken Sie auf **Installieren** und warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Marke**: Zeekr, NIO oder XPeng.
- **Gateway-URL**: die HTTPS-Adresse des Gateways zur Fahrzeug-Cloud. Die Hersteller bieten keine öffentliche API; die Integration spricht einen kleinen REST-Vertrag (`POST /login`, `GET /vehicles`, `GET /vehicles/{id}/status`, `POST /vehicles/{id}/commands/{lock|unlock|climate_on|climate_off}`), den das Gateway bereitstellen muss.
- **Konto** und **Passwort** der Hersteller-App. Das Passwort bleibt in Gladys und wird nie protokolliert.
- **Schwelle für schwachen Akku** und **Aktualisierungsintervall** (mindestens eine Minute).

Mit **Verbindung testen** prüfen Sie das Konto. Die Integration arbeitet nur über die Cloud.

## Nutzung

Jedes Fahrzeug wird zu einem Gerät: Akkustand, geschätzte Reichweite, Kilometerstand, Laden, angesteckt, Tür offen sowie zwei Befehle: **Verriegelt** und **Klima**.

## Szenen und Dashboards

- Auslöser: **Akku schwach** (Variable `battery_level`) und **Ladestatus geändert** (Variablen `state`, `battery_level`).
- Szenenaktionen: **Fahrzeug aktualisieren**, **Fahrzeug ver- oder entriegeln**, **Klima schalten**.
- Widget **Fahrzeuge**: Akku und Reichweite live, Lade- und Türstatus, Aktualisieren-Knopf.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-zeekr-nio-xpeng/issues).
