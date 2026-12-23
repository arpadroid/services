/// <reference types="jest" />

import Router from './router.js';

describe('Router', () => {
    afterEach(() => {
        document.body.innerHTML = '';
        window.history.replaceState({}, '', '/');
    });

    test('registers a route and renders its element', () => {
        const container = document.createElement('main');
        const page = document.createElement('section');
        const router = new Router({ hasDatabaseRoutes: false });

        router.setContainer(container);
        router.addRoute({ name: 'home', path: '/', type: 'common', element: page });
        router.renderRoute(router.getCurrentRoute());

        expect(router.getCurrentRoute()).toMatchObject({ name: 'home', path: '' });
        expect(container.firstElementChild).toBe(page);
    });

    test('rejects routes without a path', () => {
        const router = new Router({ hasDatabaseRoutes: false });

        expect(() => router.addRoute({ type: 'common' })).toThrow('Route path is required.');
    });

    test('finds configured routes and classifies them by type', () => {
        const router = new Router({
            hasDatabaseRoutes: false,
            routes: {
                public: {
                    '/users/:id': { name: 'user', path: '/users/:id', type: 'public' }
                }
            }
        });

        expect(router.routeExists('/users/42')).toBe(true);
        expect(router.isPublicRoute('/users/42')).toBe(true);
        expect(router.isPrivateRoute('/users/42')).toBe(false);
        expect(router.getRouteParams({ path: '/users/:id', url: '/users/42' })).toEqual({ id: '42' });
    });

    test('navigates to registered routes and updates history', async () => {
        const router = new Router({ hasDatabaseRoutes: false });
        const accountRoute = router.addRoute({ name: 'account', path: '/account', type: 'common' });

        const navigation = router.go('/account', { tab: 'profile' });
        jest.runAllTimers();
        const payload = await navigation;

        expect(window.location.pathname).toBe('/account');
        expect(window.location.search).toBe('?tab=profile');
        expect(payload.route).toBe(accountRoute);
        expect(router.getCurrentRoute()).toBe(accountRoute);
        expect(router.getPreviousURL()).toBe('');
    });

    test('merges and removes query parameters while preserving fragments', async () => {
        const router = new Router({ hasDatabaseRoutes: false });
        router.addRoute({ name: 'account', path: '/account', type: 'common' });

        const navigation = router.go('/account?tab=profile&remove=yes#summary', {
            tab: 'activity',
            remove: null
        });
        jest.runAllTimers();
        await navigation;

        expect(window.location.pathname).toBe('/account');
        expect(window.location.search).toBe('?tab=activity');
        expect(window.location.hash).toBe('#summary');
    });

    test('replaces rendered route elements', () => {
        const container = document.createElement('main');
        const home = document.createElement('section');
        const settings = document.createElement('section');
        const router = new Router({ hasDatabaseRoutes: false });

        router.setContainer(container);
        router.applyRoute({ path: '/', type: 'common', element: home });
        router.applyRoute({ path: '/settings', type: 'common', element: settings });

        expect(container.children).toHaveLength(1);
        expect(container.firstElementChild).toBe(settings);
    });
});
