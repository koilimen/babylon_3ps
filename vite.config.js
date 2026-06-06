/// <reference types="vitest" />
export default {
  server: {
    port: 5173
  },
  build: {
    // Мультистраничная сборка: платформер (index.html) и конструктор существ
    // (creator.html) собираются как отдельные точки входа.
    rollupOptions: {
      input: {
        main: 'index.html',
        creator: 'creator.html'
      }
    }
  },
  test: {
    // Чистые модули тестируются в node; интеграционные тесты ввода объявляют
    // jsdom через docblock `@vitest-environment jsdom` в своём файле.
    environment: 'node'
  }
};
