# Zeekr / NIO / XPeng

Zeekr, NIO and XPeng cars: battery, range, charging, lock and climate in Gladys.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Zeekr / NIO / XPeng**, click **Install** and wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in:

- **Brand**: Zeekr, NIO or XPeng.
- **Gateway URL**: the HTTPS address of the gateway to the vehicle cloud. The makers publish no public API, so the integration speaks one small REST contract (`POST /login`, `GET /vehicles`, `GET /vehicles/{id}/status`, `POST /vehicles/{id}/commands/{lock|unlock|climate_on|climate_off}`) that the gateway must provide.
- **Account** and **Password** of the maker's app. The password stays in Gladys and is never logged.
- **Low battery threshold** and **Refresh interval** (one minute minimum).

Use **Test the connection** to check the account. The integration works through the cloud only.

## Usage

Each vehicle becomes a device: battery level, estimated range, odometer, charging, plugged in, door open, plus two commands: **Locked** and **Climate**.

## Scenes and dashboards

- Triggers: **Low battery** (variable `battery_level`) and **Charging changed** (variables `state`, `battery_level`).
- Scene actions: **Refresh a vehicle**, **Lock or unlock a vehicle**, **Switch the climate**.
- Widget **Vehicles**: live battery and range, charging and lock state, a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-zeekr-nio-xpeng/issues).
