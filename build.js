// Inlines src/geom.js into src/page.html and writes the self-contained index.html.
const fs = require('fs'), path = require('path');
const page = fs.readFileSync(path.join(__dirname, 'src/page.html'), 'utf8');
const geom = fs.readFileSync(path.join(__dirname, 'src/geom.js'), 'utf8');
if (!page.includes('/*GEOM*/')) throw new Error('src/page.html is missing the /*GEOM*/ placeholder');
fs.writeFileSync(path.join(__dirname, 'index.html'), page.replace('/*GEOM*/', () => geom));
console.log('Wrote index.html');
