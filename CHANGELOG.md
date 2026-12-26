# Changelog

All notable changes to `@arpadroid/services` are documented in this file.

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
