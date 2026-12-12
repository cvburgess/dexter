module.exports = {
  preset: "jest-expo",
  resolver: "react-native-reanimated/jest/resolver",
  setupFiles: ["<rootDir>/jest.setup.js"],
  setupFilesAfterEnv: ["<rootDir>/jest.setupAfterEnv.js"],
  testPathIgnorePatterns: ["/node_modules/", "/app/"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native(-.*)?|@react-native|react-clone-referenced-element|expo|expo-.+|@expo(nent)?/.*|@expo-google-fonts/.*|@shopify/flash-list|camelcase|camelcase-keys|decamelize|decamelize-keys|map-obj|quick-lru|ai|@ai-sdk/.*|zod|@standard-schema/.*|eventsource-parser|@vercel/oidc|@workflow/.*)/)",
  ],
};
