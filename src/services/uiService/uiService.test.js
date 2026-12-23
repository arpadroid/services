/// <reference types="jest" />

import UIService from './uiService.js';

describe('UIService', () => {
    beforeEach(() => {
        document.body.innerHTML = '<link id="mobile-styles"><link id="dark-styles">';
        localStorage.clear();
    });

    test('updates responsive state and enables the matching stylesheet', () => {
        const service = new UIService();

        service.setPageSize(700, 900);
        jest.runAllTimers();

        expect(service.getPageSize()).toBe('mobile');
        expect(service.getUIType()).toBe('mobile');
        expect(document.body.getAttribute('data-ui')).toBe('mobile');
        expect(document.querySelector('#mobile-styles')?.hasAttribute('disabled')).toBe(false);
    });

    test('persists and applies dark mode', () => {
        const service = new UIService();

        service.toggleDarkMode(true);

        expect(localStorage.getItem('darkMode')).toBe('true');
        expect(document.querySelector('#dark-styles')?.hasAttribute('disabled')).toBe(false);
    });
});
