/**
 * @typedef {import('./router.types.js').RouteType} RouteType
 * @typedef {import('./router.types.js').RouterConfigType} RouterConfigType
 * @typedef {import('./router.types.js').HistoryType} HistoryType
 * @typedef {import('./router.types.js').RouteTypeType} RouteTypeType
 * @typedef {import('./router.types.js').PageType} PageType
 */
import { observerMixin, mergeObjects, clearLazyQueue, dummyListener, dummySignal, dummyOff } from '@arpadroid/tools';
import {
    sanitizeURL,
    matchPath,
    matchPaths,
    getPathParts,
    getURLPath,
    getParentPath
} from '@arpadroid/tools';
import APIService from '../apiService/apiService.js';

// import { Page } from '../../modules/page/page.module.js';

class Router {
    /** @type {Record<string, RouteType>} */
    routesByName = {};
    /** @type {Record<string, RouteType>} */
    routesByPath = {};
    /** @type {string} originalURL - The landing URL. */
    originalURL = window.location.href;
    /** @type {boolean} hasRouteChanged - Whether any navigation has ocurred within the application. */
    hasRouteChanged = false;
    /** @type {HistoryType} */
    history = [{ url: sanitizeURL(window.location.href) }];
    /** @type {HTMLElement} */
    container = document.body;

    //////////////////////////
    // #region Initialization
    //////////////////////////

    /**
     * Creates an instance of Router.
     * @param {RouterConfigType} config - The component configuration.
     */
    constructor(config = {}) {
        this.on = dummyListener;
        this.signal = dummySignal;
        this.off = dummyOff;
        /** @type {PageType | undefined} */
        this.routeNode = undefined;
        /** @type {RouteType | undefined} */
        this._currentRoute = undefined;
        /** @type {RouteType | undefined} */
        this._previousRoute = undefined;

        observerMixin(this);
        this.setConfig(config);
        this._initialize();
    }

    setConfig(config = {}) {
        /** @type {RouterConfigType} */
        this._config = mergeObjects(this.getDefaultConfig(), config);
    }

    getDefaultConfig() {
        return {
            basePath: '/',
            context: {},
            hasDatabaseRoutes: true,
            routeDefaults: {
                type: 'common'
            },
            routes: {
                public: {},
                private: {},
                common: {},
                dev: {}
            }
        };
    }

    _initialize() {
        this._initializeProperties();
        this._initializeRoutes();
        document.addEventListener('click', this._onNavigate);
        window.addEventListener('popstate', this._onPopState);
    }

    // #endregion Initialization

    //////////////////////////
    // #region Event Handlers
    //////////////////////////

    /**
     * Handles the popstate event.
     * @param {PopStateEvent} event
     */
    _onPopState(event) {
        /** @type {RouteType} */
        const route = this._findRoute(window.location.href) || {};
        route && (route.url = window.location.href);
        route && (route.isPopState = true);
        if (route) {
            this._onRouteChange(route, event);
        }
    }

    /**
     * @param {HTMLElement | null} targetNode
     * @returns {HTMLElement | false}
     */
    getNavigationLink(targetNode) {
        return (
            targetNode instanceof HTMLElement &&
            (targetNode.querySelector('a') || targetNode.closest('a') || targetNode)
        );
    }

    /**
     * Handles the navigation event.
     * @param {MouseEvent} event
     * @returns {boolean}
     */
    _onNavigate(event) {
        /**
         * @todo Implement Context.KeyboardTool.
         */
        // if (Context?.KeyboardTool?.isMetaPressed) {
        //     return;
        // }
        const target = event.target;
        if (!(target instanceof HTMLElement)) return false;
        const link = this.getNavigationLink(target);
        if (link && link instanceof HTMLAnchorElement && link.href) {
            const route = this._findRoute(link.href);
            if (route) {
                route.url = link.href;
                route.isPopState = false;
                event.preventDefault();
                window.history.pushState(link.href, '', link.href);
                this._onRouteChange(route, event);
            }
        }
        return false;
    }

    /**
     * Handles the route change.
     * @param {RouteType | undefined} route
     * @param {Event | undefined} event
     * @param {Record<string, any>} config
     * @returns {Promise<Record<string, any>>}
     */
    async _onRouteChange(route, event, config = {}) {
        return new Promise(resolve => {
            clearLazyQueue();
            if (route) {
                if (!(event instanceof PopStateEvent)) {
                    this._addItemToHistory(route);
                }
                this._previousRoute = this._currentRoute;
                /** @type {RouteType | undefined} */
                this._currentRoute = route;
            }
            const payload = { route, event, previousRoute: this._previousRoute, config };
            this.signal('route_change', payload);
            this._onRouteChanged(payload);
            requestAnimationFrame(() => {
                this.signal('route_changed', payload);
                resolve(payload);
            });
        });
    }

    /**
     * Handles the route change.
     * @param {{
     * route: RouteType | undefined,
     * previousRoute?: RouteType,
     * config: Record<string, any>
     * }} payload
     * @returns {void}
     */
    _onRouteChanged({ route, previousRoute, config = {} }) {
        const newElement = route?.element;
        if (!newElement) {
            return;
        }
        const refreshAll = Boolean(config?.refreshAll);
        if (!refreshAll && previousRoute?.element === newElement) {
            return;
        }
        this._replacePage(newElement);
    }

    // #endregion Event Handlers

    ///////////////////
    // #region Routing
    ///////////////////

    /**
     * Pre-processes the route before navigation occurs.
     * @param {RouteType} route
     * @returns {RouteType}
     * @throws {Error}
     */
    preprocessRoute(route) {
        /** @todo Implement User Context. */
        // if (route?.type === 'private' && !Context.User.isLoggedIn()) {
        //     Context.User.setLoginRedirect(this.getRoute());
        //     return this._findRoute('/login');
        // }
        // if (route?.type === 'public' && Context.User.isLoggedIn()) {
        //     const rv = this._findRoute('/');
        //     if (rv) {
        //         return rv;
        //     }
        // }
        if (!route) {
            return this.addDbRoute(this.getRoute()) ?? this.get404Route();
        }
        return route;
    }

    render404() {
        const route = this.get404Route();
        this.applyRoute(route);
    }

    renderRoute(_route = this.getCurrentRoute()) {
        const route = _route && this.preprocessRoute(_route);
        if (route && route !== _route && route.path !== '/404') {
            const url = route.url ?? route.path;
            window.history.replaceState(url, '', url);
        }
        this._currentRoute = route;
        const routeNode = /** @type {PageType} */ (route && this._renderRoute(route));
        routeNode && this._replacePage(routeNode);
        return this.routeNode;
    }

    /**
     * @param {RouteType} _route
     * @returns {boolean}
     */
    authorizeRoute(_route) {
        return true;
        /** @todo Implement User Context. */
        // const { accessGroups } = route;
        // const userGroup = Context.User.getAccessGroup();
        // return !accessGroups?.length || accessGroups.includes(userGroup);
    }

    /**
     * @param {RouteType} route
     * @returns {PageType | undefined}
     */
    _renderRoute(route) {
        if (!this.authorizeRoute(route)) {
            this.go('/');
            return;
        }
        return route.element;
    }

    /**
     * @param {PageType} newPage
     */
    async _replacePage(newPage) {
        if (this.routeNode?.parentNode) {
            if (this.routeNode !== newPage) {
                this.routeNode.parentNode.replaceChild(newPage, this.routeNode);
            }
        } else {
            this.container.appendChild(newPage);
        }
        this.routeNode = newPage;
    }

    /** @param {HTMLElement} [container] */
    setContainer(container = document.body) {
        this.container = container;
        if (this.routeNode && this.routeNode.parentNode !== container) {
            container.appendChild(this.routeNode);
        }
    }

    // #endregion Routing

    /**
     * @param {RouteType} route
     * @returns {void}
     */
    _addItemToHistory(route) {
        route.url && (route.url = sanitizeURL(route.url));
        this.history.push(route);
    }

    _initializeProperties() {
        /** @type {string} this._route */
        this._route = this.getRoute();
        /** @type {string} */
        this.originalRoute = this._route;
        this._onNavigate = this._onNavigate.bind(this);
        this._onPopState = this._onPopState.bind(this);
    }

    _initializeRoutes() {
        this.getAllRoutesArray().forEach(route => this._setupRoute(route));
    }

    /** @param {RouteType | (() => RouteType)} route */
    _setupRoute(route) {
        if (typeof route === 'function') route = route();
        const key = route.name || route.path;
        this.routesByName && key && (this.routesByName[key] = route);
    }

    initialize() {
        this._initializeRoute();
    }

    /** @param {string | undefined} route */
    _initializeRoute(route = this._route) {
        if (route) {
            this._currentRoute = this._findRoute('/');
        }
    }

    /**
     * @param {string} url
     * @returns {RouteType | undefined}
     */
    _findRoute(url) {
        url = sanitizeURL(url);
        let route = this.routesByPath[url];
        if (route) return route;
        route = this.routesByPath[url.split('?')[0]];
        if (route) return route;
        const routes = this.getAllRoutes();
        for (const [routePath, route] of Object.entries(routes)) {
            if (matchPath(url, routePath)) {
                return route;
            }
        }
    }

    /**
     * @param {RouteType} _route
     * @returns {RouteType | undefined}
     * @throws {Error}
     */
    addRoute(_route) {
        const providedPath = _route.path;
        _route.path = sanitizeURL(providedPath || '');
        const route = mergeObjects(this._config?.routeDefaults, _route);
        if (!providedPath) throw new Error('Route path is required.');
        if (!route?.type) throw new Error('Route type is required.');
        if (_route.path === this.getRoute()) {
            this._currentRoute = route;
        }
        if (this.routesByPath[route.path]) return;
        this._addRoute(route);
        this._setupRoute(route);
        return route;
    }

    /**
     * @param {RouteType} route
     * @throws {Error}
     */
    _addRoute(route) {
        const type = route.type || '';
        const path = route.path || '';
        if (!type) throw new Error('Route type is required.');
        const routes = this._config?.routes || {};
        if (!routes[type]) routes[type] = {};
        routes[type][path] = route;
        this.routesByPath[path] = route;
    }
    /**
     * Replaces the current route content with the passed one, without any preprocessing or URL change.
     * @param {RouteType} route
     */
    applyRoute(route) {
        this._currentRoute = route;
        const node = this._renderRoute(route);
        node && this._replacePage(node);
    }

    /**
     * @param {string} path
     * @returns {RouteType | undefined}
     */
    addDbRoute(path) {
        if (!this._config?.hasDatabaseRoutes) {
            return;
        }
        const existing = this._findRoute(path);
        if (existing) {
            return;
        }
        return this.addRoute({ path });
    }

    /** @param {string} path */
    deleteRoute(path) {
        path = sanitizeURL(path || '');
        const route = this._findRoute(path);
        if (route) {
            route.path && delete this.routesByPath[route.path];
            route.type && delete this._config?.routes?.[route.type]?.[path];
            route.name && delete this.routesByName[route.name];
        }
    }

    /** @param {string} route */
    setRoute(route) {
        this.hasRouteChanged = true;
        this._route = sanitizeURL(route);
    }

    /////////////////////////////
    // #region Getters
    /////////////////////////////

    get404Route() {
        const route = this._findRoute('/404');
        if (!route) {
            throw Error('No route found, make sure you define a 404 route via Router.addRoute');
        }
        return route;
    }

    getCurrentRoute() {
        return this._currentRoute || this._findRoute(window.location.href);
    }

    getPrevRoute() {
        return this._previousRoute;
    }

    getAllRoutesArray() {
        return Object.values(this.getAllRoutes());
    }

    /**
     * @param {RouteTypeType} routeType
     * @returns {string[]}
     */
    getAllRoutePaths(routeType) {
        const typeRoutes = this.getRoutesByType(routeType);
        return (typeRoutes && Object.keys(typeRoutes).map(route => typeRoutes[route]?.path || '')) || [];
    }

    /**
     * @param {RouteTypeType} routeType
     * @returns {Record<string, RouteType> | undefined}
     */
    getRoutesByType(routeType) {
        return this._config?.routes?.[routeType];
    }

    getAllRoutes() {
        return {
            ...(this._config?.routes?.public ?? {}),
            ...(this._config?.routes?.private ?? {}),
            ...(this._config?.routes?.common ?? {}),
            ...(this._config?.routes?.dev ?? {})
        };
    }

    getPreviousURL() {
        const historyItem = this.history[this.history.length - 2];
        return historyItem?.url;
    }

    getPreviousPath() {
        return getURLPath(this.getPreviousURL());
    }

    getOriginalURL() {
        return sanitizeURL(this.originalURL);
    }

    /**
     * @returns {string}
     */
    getRoute() {
        return sanitizeURL(window.location.href);
    }
    // #endregion Getters

    //////////////////////////////////
    // #region Is
    //////////////////////////////////

    /**
     * Returns true if the route doesn't require authentication to be accessed.
     * @param {string} route
     * @returns {boolean}
     */
    isPublicRoute(route = this.getRoute()) {
        return matchPaths(route, this.getAllRoutePaths('public'));
    }

    /**
     * Returns true if the route requires authentication to be accessed.
     * @param {string} route
     * @returns {boolean}
     */
    isPrivateRoute(route = this.getRoute()) {
        return matchPaths(route, this.getAllRoutePaths('private'));
    }

    isPopState() {
        return this._currentRoute?.isPopState;
    }

    /**
     * @param {string} route
     * @returns {boolean}
     */
    isCommonRoute(route = this.getRoute()) {
        return matchPaths(route, this.getAllRoutePaths('common'));
    }

    /**
     * @param {string} route
     * @returns {boolean}
     */
    isDevRoute(route = this.getRoute()) {
        return matchPaths(route, this.getAllRoutePaths('dev'));
    }

    /**
     * @param {string} route
     * @returns {boolean}
     */
    isHome(route = this.getRoute()) {
        return matchPath(route, '/');
    }

    /**
     * @param {string} route
     * @returns {boolean}
     */
    isLogout(route = this.getRoute()) {
        return matchPath(route, '/logout');
    }

    /**
     * @param {string} route
     * @returns {boolean}
     */
    isLogin(route = this.getRoute()) {
        return matchPath(route, '/login');
    }

    //////////////////////////////////
    // #endregion Is
    //////////////////////////////////

    /**
     * Navigates to the specified route.
     * @param {string} _url
     * @param {Record<string, any>} [params]
     * @param {Record<string, any>} [config]
     * @param {boolean} [_encode]
     * @returns {Promise<Record<string, any>>}
     */
    async go(_url, params = {}, config = {}, _encode = true) {
        return new Promise(resolve => {
            requestAnimationFrame(() => {
                const isAbsolute = URL.canParse(_url);
                const target = new URL(_url, window.location.origin);
                for (const [name, value] of Object.entries(params)) {
                    if (value === null || typeof value === 'undefined') {
                        target.searchParams.delete(name);
                    } else {
                        target.searchParams.set(name, String(value));
                    }
                }
                const url = isAbsolute
                    ? target.href
                    : `${target.pathname}${target.search}${target.hash}`;
                const route = this._findRoute(url);
                if (route) {
                    route.isPopState = false;
                    route.url = url;
                }
                window.history.pushState(url, '', url);
                this._onRouteChange(route, undefined, config).then(resolve);
            });
        });
    }

    refreshPage() {
        this.go(window.location.href, {}, { refreshAll: true }, false);
    }

    goToParent() {
        const parentPath = getParentPath(this.getRoute());
        this.go(parentPath);
    }

    /**
     * @param {RouteType} [route]
     * @returns {Record<string, any>}
     */
    getRouteParams(route = this.getCurrentRoute()) {
        if (!route) {
            return {};
        }
        const urlParts = getPathParts(route.url);
        const pathParts = getPathParts(route.path);
        /** @type {Record<string, any>} */
        const params = {};
        /**
         * Processes a part of the path.
         * @param {string} pathPart
         * @param {number} index
         */
        const processPart = (pathPart, index) => {
            if (pathPart.startsWith(':')) {
                params[pathPart.substr(1)] = urlParts[index];
            }
        };
        pathParts.forEach(processPart);
        return params;
    }

    fetchRoutes() {
        if (!this._config?.hasDatabaseRoutes) {
            return Promise.resolve({});
        }
        return APIService.fetch('/api/core/get-routes').then(response => {
            const routes = response?.value?.payload ?? {};
            for (const [routePath] of Object.entries(routes)) {
                this.addDbRoute(`/${routePath}`);
            }
            return Promise.resolve(response);
        });
    }

    /**
     * @param {string} path
     * @returns {boolean}
     */
    routeExists(path) {
        const route = this._findRoute(path);
        return Boolean(route);
    }
}

export default Router;
