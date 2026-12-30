# Changelog

All notable changes to `@arpadroid/services` are documented in this file.

## 1.1.3 - 2026-12-30

### Changed

- Synchronized every package version at `1.1.3`.
- Replaced local development file references with registry-resolvable ranges: `@arpadroid/module` at `^1.1.2` and other internal packages at `^1.1.0`.

## 1.1.2 - 2026-12-30

### Changed

- Synchronized the package and internal Arpadroid requirements with the coordinated `1.1.2` suite release.

## 1.1.1 - 2026-12-30

### Changed

- Synchronized the package version and release metadata with the coordinated Arpadroid `1.1.1` suite release.

## 1.1.0 - 2026-12-25

### Changed

- Aligned this package and its `@arpadroid` dependency requirements with the coordinated `1.1.0` release.

## 0.0.2 - 2026-12-24

### Fixed

- Removed `@arpadroid/module` from consumer peer requirements and classified it as development tooling.
- Prevented router navigation paths from being parsed as query parameters when merging route parameters.

## 0.0.1 - 2026-12-24

- Added the public `APIService`, `Router`, and `UIService` service exports.
- Added generated TypeScript declarations for service APIs and configuration models.
- Added the Arpadroid build configuration subpath.
- Established the ESM package entry point and publish metadata.
