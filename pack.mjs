// Run with Node from any working directory. The deployed site only needs docs/.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./docs/', import.meta.url));
const assets = join(root, 'assets');
const read = file => readFileSync(join(root, file), 'utf8');
const encode = (file, mime) => 'data:' + mime + ';base64,' + readFileSync(join(assets, file)).toString('base64');

function photoScript(files) {
  const data = Object.fromEntries(files.map(file => [
    basename(file, extname(file)), encode(file, 'image/jpeg')
  ]));
  return 'window.FIELD_FILES = ' + JSON.stringify(data) + ';\n';
}

// Data URLs keep the two photographs readable by Canvas even over file://.
writeFileSync(join(root, 'photos.js'), photoScript(['crown-a.jpg', 'crown-b.jpg']));
console.log('Built docs/photos.js');

if (!process.argv.includes('--photos-only')) {
  const files = readdirSync(assets).sort();
  const photos = photoScript(files.filter(name => /\.jpe?g$/i.test(name)));
  const licenses = files.filter(name => /-LICENSE\.txt$/i.test(name))
    .map(name => '/* ' + name + '\n' + read('assets/' + name).replaceAll('*/', '* /') + '\n*/').join('\n');
  const css = read('style.css').replace(
    /url\(\s*(['"]?)(?:\.\/)?assets\/([\w.-]+\.woff2)\1\s*\)/gi,
    (_, quote, name) => 'url("' + encode(name, 'font/woff2') + '")'
  );
  let html = read('index.html');
  const styleLink = '<link rel="stylesheet" href="style.css">';
  if (!html.includes(styleLink)) throw new Error('Missing style.css link');
  html = html.replace(styleLink, () => '<style>\n' + licenses + '\n' + css + '\n</style>');
  for (const name of ['photos.js', 'data.js', 'physics.js', 'chemistry.js', 'app.js']) {
    const tag = '<script src="' + name + '"></script>';
    if (!html.includes(tag)) throw new Error('Missing script tag for ' + name);
    const source = name === 'photos.js' ? photos : read(name);
    html = html.replace(tag, () => '<script>\n' + source.replace(/<\/script/gi, '<\\/script') + '\n</script>');
  }
  const output = fileURLToPath(new URL('./Crown-Shyness.html', import.meta.url));
  writeFileSync(output, html);
  console.log('Built ' + output);
}
