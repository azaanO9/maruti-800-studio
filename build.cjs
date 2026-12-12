const fs = require('fs')
require('esbuild').buildSync({
  entryPoints: ['view.js'],
  loader: { '.bin': 'binary', '.hdr': 'binary' },
  bundle: true,
  outfile: 'studio.js',
  minify: true,
})
fs.writeFileSync(
  'Studio.html',
  fs
    .readFileSync('index.html', 'utf8')
    .replace(
      '<link rel="stylesheet" href="studio.css">',
      () => '<style>' + fs.readFileSync('studio.css', 'utf8') + '</style>',
    )
    .replace(
      /<script src=.*<\/script>/,
      () => '<script>' + fs.readFileSync('studio.js', 'utf8') + '</script>',
    ),
)
