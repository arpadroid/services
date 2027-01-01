# README - **_`@arpadroid/services`_**

![version](https://img.shields.io/badge/version-1.1.3-lightblue)
![node version](https://img.shields.io/badge/node-%3E%3D22.22.0-lightyellow)
![npm version](https://img.shields.io/badge/npm-%3E%3D10.9.3-pink)

> **_Links:_** 🌐 [Repository](https://github.com/arpadroid/services) | 📝 [Changelog](CHANGELOG.md) | 🐛 [Issues](https://github.com/arpadroid/services/issues) | 🤝 [Contributing](#contributing)

> Browser service primitives for API requests, client-side routing, and responsive UI state. The package ships an ESM bundle and TypeScript declarations.

<details class="toc">
<summary><strong>📑 Table Of Contents</strong></summary>

- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Public API](#-public-api)
- [Module Format and Dependencies](#-module-format-and-dependencies)
- [Development](#-development)
- [Arpadroid Ecosystem](#-arpadroid-ecosystem)
- [Contributing](#-contributing)
- [License](#-license)

</details>

## ✨ Features

🌐 **API Requests** - GET and mutation helpers, query preprocessing, upload, download, and bearer-token utilities<br>
🧭 **Client Routing** - Named and path-based routes, history navigation, and route lifecycle signals<br>
📐 **Responsive UI** - Page-size classification, responsive stylesheet switching, and dark-mode stylesheet state<br>
🎯 **Type Safe** - Public service and configuration types generated from the source API<br>
📦 **Single Bundle** - Tree-shakeable ESM with `@arpadroid/tools` bundled for runtime use

## 📦 Installation

```bash
npm install @arpadroid/services
```

Node.js 22.22 or newer and npm 10.9.3 or newer are supported. `APIService` can use the Fetch API in either environment; constructing `Router` or `UIService` requires browser globals and a document.

The package does not include CSS or assets. It is ESM-only and has no package initialization side effects.

## 🚀 Quick Start

### API Requests

```javascript
import { APIService } from '@arpadroid/services';

const response = await APIService.fetch('/api/users/{userId}', {
    query: {
        userId: '42',
        include: 'profile'
    }
});

console.log(response.value);
```

`APIService` also exposes `options`, `post`, `put`, `delete`, `upload`, `download`, and auth helpers. The package preserves the fetched `Response` and stores parsed response data in `response.value`.

```javascript
const created = await APIService.post('/api/users', {
    headers: APIService.getDefaultPostHeaders(),
    body: { name: 'Ada' }
});
```

### Routing

```javascript
import { Router } from '@arpadroid/services';

const router = new Router({
    routes: {
        common: {
            '/': {
                path: '/',
                type: 'common',
                element: document.querySelector('#home-page')
            }
        },
        public: {},
        private: {},
        dev: {}
    }
});

router.initialize();
```

The router intercepts matching document links, updates browser history, emits `route_change` and `route_changed` signals, and replaces its configured route container when routes change.

### Responsive UI State

```javascript
import { UIService } from '@arpadroid/services';

const ui = new UIService({
    uiSizes: {
        mobile: 800,
        desktop: 1440
    }
});

ui.on('UI_TYPE', type => console.log('UI type:', type));
```

`UIService` tracks page dimensions, classifies responsive sizes, sets `data-ui` on `document.body`, switches configured link elements, and persists dark-mode preference in local storage.

### Build Configuration Subpath

`@arpadroid/services/arpadroid.config` exports this package's Arpadroid build configuration for the build ecosystem:

```javascript
import config from '@arpadroid/services/arpadroid.config';

console.log(config);
```

This subpath is build-tooling configuration, not an application runtime entry point. It relies on the declared `@arpadroid/module` peer dependency.

## 📖 Public API

The root entry point exports:

- `APIService` - Fetch helpers, response handling, file transfer, and bearer-token helpers.
- `Router` - Browser navigation, route registration, history, and rendering.
- `UIService` - Responsive dimensions, UI classification, stylesheets, and dark mode.

The declaration entry point exports these configuration and model types:

- `HeadersType`, `APIServiceConfigType`
- `RouteType`, `RouteTypeType`, `RouterConfigType`, `RoutesType`, `HistoryItemType`, `HistoryType`, `PageType`
- `UIServiceConfigType`, `UIServiceStyleType`, `UISizesType`, `PageSizeType`, `PageSizesType`

## 🎯 Module Format and Dependencies

The package is ESM-only (`"type": "module"`). Consumers can import the root package and the `@arpadroid/services/arpadroid.config` subpath documented above. TypeScript declarations resolve through the root export map.

The root bundle is self-contained for `@arpadroid/tools`; tools is a development dependency because it is bundled at build time. `@arpadroid/module` is a peer dependency only for the Arpadroid configuration subpath and its build tooling. The package exposes no CLI, custom elements, CSS entry point, or shipped assets.

## 🧑‍💻 Development

```bash
npm ci
npm run clean
npm install
npm run build
npm run check:types
npm run lint
npm test
```

`clean` removes installed dependencies and restores them. After running it, wait for its reinstall to finish before invoking another gate. `prepublishOnly` runs build, type, lint, and test gates against the installed release environment.

The Jest suite covers API URL and response behavior, router registration and rendering, responsive UI state, and dark-mode persistence. The package does not include a separate Storybook or browser-suite dependency.

## 🌟 Arpadroid Ecosystem

This module is part of the @arpadroid package ecosystem, alongside core utilities, UI components, navigation, forms, messaging, media, context, resources, and internationalization packages.

## 🤝 Contributing

Issues and contribution requests should be submitted through the [repository issue tracker](https://github.com/arpadroid/services/issues).

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.
