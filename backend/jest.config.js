/**
 * Configuration Jest du backend.
 * Les tests s'exécutent sur une base SQLite temporaire et isolée : la base de
 * production (backend/database.sqlite) ne doit jamais être modifiée par les tests.
 */
module.exports = {
    testEnvironment: 'node',
    setupFiles: ['<rootDir>/tests/setup/testEnv.js'],
};
