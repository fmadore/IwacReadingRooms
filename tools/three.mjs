// Bundles the classes of three.js that the engine uses, and nothing else: asset/lib/three-<version>.min.js.
//   npm pack three@<version>, unpack it outside the repository, then
//   node tools/three.mjs <the folder that holds its package.json>
//
// Then change the version in the imports of asset/js/, delete the old file, run npm run verify, and compare the room before and
// after, by day and in the evening: a release of three.js can change lights, shadows or tone mapping. asset/js/matieres.js
// rewrites parts of its shaders and is the first thing to break.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const USED = `
  WebGLRenderer, Scene, PerspectiveCamera, Group, Object3D, Mesh, InstancedMesh, BufferGeometry, BufferAttribute,
  Float32BufferAttribute, InstancedBufferAttribute, BoxGeometry, PlaneGeometry, CylinderGeometry, LatheGeometry, SphereGeometry,
  MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, ShadowMaterial, MeshDepthMaterial,
  Texture, DataTexture, CanvasTexture, TextureLoader, WebGLRenderTarget, PMREMGenerator,
  SpotLight, DirectionalLight, HemisphereLight,
  Color, Vector2, Vector3, Vector4, Quaternion, Euler, Matrix3, Matrix4, Plane, Box3, Sphere, Ray, Raycaster, MathUtils,
  SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace, RepeatWrapping, ClampToEdgeWrapping, MirroredRepeatWrapping,
  LinearFilter, NearestFilter, LinearMipmapLinearFilter, RGBAFormat, RedFormat, UnsignedByteType, HalfFloatType, FloatType,
  PCFShadowMap, PCFSoftShadowMap, VSMShadowMap, BasicShadowMap,
  NoToneMapping, LinearToneMapping, ACESFilmicToneMapping, AgXToneMapping, NeutralToneMapping,
  FrontSide, BackSide, DoubleSide, NormalBlending, AdditiveBlending, MultiplyBlending, CustomBlending, DynamicDrawUsage, REVISION`;

const folder = process.argv[2];
if (!folder) throw new Error('node tools/three.mjs <the unpacked three package>');
const { version } = JSON.parse(await readFile(path.join(folder, 'package.json'), 'utf8'));
const lib = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../asset/lib'), outfile = path.join(process.argv[3] ?? lib, `three-${version}.min.js`);
await build({
  stdin: { contents: `export { ${USED} } from 'three';`, resolveDir: folder },
  alias: { three: path.resolve(folder, 'build/three.module.js') },
  outfile, bundle: true, minify: true, format: 'esm', target: 'es2022', logLevel: 'warning',
});
console.log(outfile);
