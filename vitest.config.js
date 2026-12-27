import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'happy-dom',
    coverage: {
      include: ['src/**/*.js'],
      reporter: ['text', 'html', 'json-summary'],
      reportsDirectory: './reports/coverage',
      thresholds: {
        lines: 80, statements: 80,
        'src/{motion,render,scroll,atlas,instruments,expedition,flight,exhibits,phenomena,prints,sculpture}.js': {lines: 90, statements: 90}
      }
    }
  }
})
