// jest.config.js
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  // Add more setup options before each test is run
  // setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // if using TypeScript with a baseUrl set to the root directory then you need the below for alias' to work
  moduleDirectories: ['node_modules', '<rootDir>/'],
  testEnvironment: 'jest-environment-jsdom',
  globalSetup: '<rootDir>/jest.global-setup.js',
  moduleNameMapper: {
    axios: 'axios/dist/node/axios.cjs',
    // Jest picks the legacy folder entry (an ES module) instead of the package exports
    '^@tiptap/pm/(.*)$': '<rootDir>/node_modules/@tiptap/pm/dist/$1/index.cjs',
    '^@tiptap/core/(jsx-runtime|jsx-dev-runtime)$':
      '<rootDir>/node_modules/@tiptap/core/$1/index.cjs',
    // Same aliases as tsconfig.json paths, so jest.mock() can use them too
    '^@/(components|entities|services|styles)/(.*)$': '<rootDir>/$1/$2',
  },
}

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig)
