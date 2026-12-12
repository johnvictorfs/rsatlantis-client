const path = require('path')
const { defineConfig } = require('vite')
const { createVuePlugin } = require('vite-plugin-vue2')
const { default: ViteComponents, VuetifyResolver } = require('vite-plugin-components')

module.exports = defineConfig({
  plugins: [
    createVuePlugin(),
    ViteComponents({
      customComponentResolvers: [VuetifyResolver()]
    })
  ],
  server: {
    port: 8080
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: '@import "./src/scss/main.scss";'
      }
    }
  },
  resolve: {
    alias: [
      {
        find: '@',
        replacement: path.resolve(__dirname, 'src')
      },
      {
        find: /^~.+/,
        replacement: (val) => {
          return val.replace(/^~/, '')
        }
      }
    ]
  }
})
