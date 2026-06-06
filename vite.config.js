/// <reference types="vitest" />
export default {
  server: {
    port: 5173
  },
  test: {
    // Чистые модули тестируются в node; интеграционные тесты ввода объявляют
    // jsdom через docblock `@vitest-environment jsdom` в своём файле.
    environment: 'node'
  }
};
