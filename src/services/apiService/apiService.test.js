/// <reference types="jest" />

import APIService from './apiService.js';

const originalFetch = globalThis.fetch;

describe('APIService', () => {
    afterEach(() => {
        globalThis.fetch = originalFetch;
        localStorage.clear();
        jest.restoreAllMocks();
    });

    test('preprocesses URL parameters and preserves remaining query values', () => {
        const params = { userId: 42, include: 'profile' };

        expect(APIService.preprocessURL('/api/users/{userId}', params)).toBe(
            '/api/users/42?include=profile'
        );
        expect(params).toEqual({ include: 'profile' });
    });

    test('provides JSON headers for POST requests', () => {
        expect(APIService.getConfig({ method: 'POST' })).toMatchObject({
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
            }
        });
    });

    test('parses successful JSON responses', async () => {
        /** @type {Record<string, any>} */
        const response = {
            ok: true,
            text: jest.fn().mockResolvedValue('{"id":42}')
        };

        await expect(APIService.onFetchSuccess(response)).resolves.toEqual({ id: 42 });
        expect(response.value).toEqual({ id: 42 });
    });

    test('serializes request options for fetch', async () => {
        /** @type {Record<string, any>} */
        const response = {
            status: 200,
            ok: true,
            text: jest.fn().mockResolvedValue('{"created":true}')
        };
        globalThis.fetch = jest.fn().mockResolvedValue(response);

        await APIService.fetch('/api/users/{userId}', {
            method: 'POST',
            query: { userId: '42', expand: 'profile' },
            body: { name: 'Ada' }
        });

        expect(globalThis.fetch).toHaveBeenCalledWith('/api/users/42?expand=profile', {
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            method: 'POST',
            body: '{"name":"Ada"}'
        });
    });

    test.each([
        ['options', 'OPTIONS', APIService.options.bind(APIService, '/api/users')],
        ['post', 'POST', APIService.post.bind(APIService, '/api/users')],
        ['put', 'PUT', APIService.put.bind(APIService, '/api/users')],
        ['delete', 'DELETE', APIService.delete.bind(APIService, '/api/users')]
    ])('%s assigns the expected HTTP method', async (methodName, method, request) => {
        const fetchRequest = jest.spyOn(APIService, 'fetch').mockResolvedValue({});

        await request({ query: { page: '1' } });

        expect(fetchRequest).toHaveBeenCalledWith('/api/users', {
            method,
            query: { page: '1' }
        });
    });

    test('rejects server and unsuccessful HTTP responses', async () => {
        const serverResponse = { status: 500 };
        /** @type {Record<string, any>} */
        const clientResponse = { status: 422, ok: false, text: jest.fn().mockResolvedValue('{"error":true}') };

        await expect(APIService.onFetched(serverResponse)).rejects.toBe(serverResponse);
        await expect(APIService.onFetchSuccess(clientResponse)).rejects.toBe(clientResponse);
        expect(clientResponse.value).toEqual({ error: true });
    });

    test('stores and applies authorization headers', () => {
        APIService.setAuthToken(new Headers({ authorization: 'Bearer token' }));

        expect(localStorage.getItem('auth-bearer-token')).toBe('Bearer token');
        expect(APIService.addAuth({ Accept: 'application/json' })).toEqual({
            Accept: 'application/json',
            authorization: 'Bearer token'
        });
    });
});
