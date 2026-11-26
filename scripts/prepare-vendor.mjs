import fs from 'fs';
import path from 'path';

const root = process.cwd();
const src = path.join(root, 'node_modules', 'three');
const dst = path.join(root, 'vendor', 'three');

if (fs.existsSync(src)) {
  fs.mkdirSync(path.join(dst, 'build'), { recursive: true });
  fs.mkdirSync(path.join(dst, 'examples', 'jsm', 'controls'), { recursive: true });
  fs.copyFileSync(path.join(src, 'build', 'three.module.js'), path.join(dst, 'build', 'three.module.js'));
  fs.copyFileSync(path.join(src, 'build', 'three.core.js'), path.join(dst, 'build', 'three.core.js'));
  fs.copyFileSync(
    path.join(src, 'examples', 'jsm', 'controls', 'OrbitControls.js'),
    path.join(dst, 'examples', 'jsm', 'controls', 'OrbitControls.js')
  );
  if (fs.existsSync(path.join(src, 'LICENSE'))) {
    fs.copyFileSync(path.join(src, 'LICENSE'), path.join(dst, 'LICENSE'));
  }
  console.log('Prepared vendor/three assets.');
} else if (!fs.existsSync(path.join(dst, 'build', 'three.module.js'))) {
  throw new Error('three package not found in node_modules or vendor.');
}
