/** @type {import('jest').Config} */
module.exports = {
  testMatch: ['<rootDir>/test/*.test.js'],
  // Report to Orangebeard only where a token is configured (the pipelines)
  reporters: process.env.ORANGEBEARD_TOKEN
    ? ['default', '@orangebeard-io/jest-listener']
    : ['default'],
};
