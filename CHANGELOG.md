# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-04

### Added

- First version of the Zeekr / NIO / XPeng integration, created from the Gladys JavaScript template.
- One device per vehicle (battery level, range, odometer, charging, plugged in, door open) with lock and climate commands, over a cloud gateway.
- Scene triggers `low_battery` and `charging_changed`, scene actions `refresh_vehicle`, `lock_vehicle` and `set_climate`, and the `fleet_status` dashboard widget.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Changed

- `@gladysassistant/integration-sdk` checked: already at the latest version (0.16.1).

### Removed

- The template's demo devices, weather driver, demo scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-zeekr-nio-xpeng/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-zeekr-nio-xpeng/releases/tag/v1.1.0
