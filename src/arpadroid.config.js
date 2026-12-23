/** @type {import('@arpadroid/module').BuildConfigType} */
const config = {
    buildType: 'library',
    buildI8n: false,
    buildTypes: true,
    jest: {
        environment: 'jsdom',
        testMatch: ['<rootDir>/src/**/*.test.js']
    }
};

export default config;
