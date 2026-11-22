module.exports = {
  globDirectory: 'dist',
  globPatterns: ['**/*.{html,js,css,json,ico,png,svg,ttf,woff,woff2}'],
  swDest: 'dist/sw.js',
  clientsClaim: true,
  skipWaiting: true,
  cleanupOutdatedCaches: true,
  maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
};