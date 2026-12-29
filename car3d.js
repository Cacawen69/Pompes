import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export function createViewer(host) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .85;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(3, 6, 4); scene.add(sun); scene.environmentIntensity = .75;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  const el = renderer.domElement; el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'; host.append(el);
  const controls = new OrbitControls(camera, el);
  Object.assign(controls, {enablePan: false, enableDamping: true, minDistance: 2.6, maxDistance: 14, maxPolarAngle: Math.PI * .52});
  let current = null, wanted = null, raf = 0;
  const draw = () => renderer.render(scene, camera);
  const loop = () => { raf = requestAnimationFrame(loop); if (controls.update()) draw(); };
  const reset = () => { const d = camera.aspect < 1.3 ? 9.6 : 8; camera.position.set(.68, .32, .68).normalize().multiplyScalar(d); controls.target.set(0, .55, 0); controls.update(); draw(); };
  new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(); }).observe(host);
  return {
    reset, turn() { controls.autoRotate = !controls.autoRotate; }, start() { if (!raf) loop(); }, stop() { cancelAnimationFrame(raf); raf = 0; },
    async load(url, onProgress) {
      wanted = url; if (current) { scene.remove(current); current.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k in m) m[k]?.isTexture && m[k].dispose(); m.dispose(); } } }); } current = null; draw();
      const model = (await loader.loadAsync(url, e => e.total && onProgress?.(e.loaded / e.total))).scene; if (wanted !== url) return false;
      const wrap = new THREE.Group(); wrap.add(model); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.setScalar(1);
      let box = new THREE.Box3().setFromObject(model); const s = box.getSize(new THREE.Vector3());
      if (s.z > s.x) model.rotation.y = Math.PI / 2;
      model.scale.setScalar(4.2 / Math.max(s.x, s.z)); box = new THREE.Box3().setFromObject(model);
      const m = box.getCenter(new THREE.Vector3()); model.position.set(-m.x, -box.min.y, -m.z);
      const ys = []; wrap.updateMatrixWorld(true); const v = new THREE.Vector3();
      model.traverse(o => { if (!o.isMesh) return;
        for (const q of [o.material].flat()) if (/rubber|tyre|tire|sidewall|tread|pneu/i.test(q.name)) { q.metalness = 0; q.roughness = .92; q.envMapIntensity = .25; q.specularIntensity = .2; }
        const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 7) ys.push(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).y); });
      ys.sort((a, b) => a - b); model.position.y -= ys[Math.floor(ys.length * .003)] || 0;   // ignore les éléments cachés sous le sol
      scene.add(wrap); current = wrap; reset(); return true;
    }
  };
}
const MODELS = {"Peugeot|106 Rallye": ["peugeot-106", "Peugeot 106 Rallye", "Ricy", "CC-BY-4.0", "https://sketchfab.com/3d-models/peugeot-106-rallye-30aac6cc818745878a5b5a0054264c5b", "http://creativecommons.org/licenses/by/4.0/"], "Peugeot|206": ["peugeot-206", "Peugeot 206 GLB", "Vini2011", "CC-BY-4.0", "https://sketchfab.com/3d-models/peugeot-206-glb-1d278036c89d489bb47ccd33b0effa21", "http://creativecommons.org/licenses/by/4.0/"], "Peugeot|208": ["peugeot-208", "2021 Peugeot 208", "tonielpro520", "CC-BY-4.0", "https://sketchfab.com/3d-models/2021-peugeot-208-c3a458884cf7434fa99b2172c96061a4", "http://creativecommons.org/licenses/by/4.0/"], "Renault|12": ["renault-12", "VEHICLE - RENAULT 12", "Thcyrax", "CC-BY-4.0", "https://sketchfab.com/3d-models/vehicle-renault-12-2805526e30f2478984ad6409b9391181", "http://creativecommons.org/licenses/by/4.0/"], "Citroën|ë-C3": ["citroen-ec3", "2025 Citroën ë-C3", "tonielpro520", "CC-BY-4.0", "https://sketchfab.com/3d-models/2025-citroen-e-c3-8cc7990f48ea4dd58122d748ebc601c3", "http://creativecommons.org/licenses/by/4.0/"], "Ferrari|288 GTO": ["ferrari-288-gto", "1984 Ferrari 288 GTO", "Res1n", "CC-BY-4.0", "https://sketchfab.com/3d-models/1984-ferrari-288-gto-770fd539a4cd40e1a38475881a5fa5d8", "http://creativecommons.org/licenses/by/4.0/"], "Lamborghini|Aventador SVJ": ["lamborghini-svj", "Lamborghini Aventador SVJ SDC ( FREE )", "SDC PERFORMANCE™️", "CC-BY-4.0", "https://sketchfab.com/3d-models/lamborghini-aventador-svj-sdc-free-784e4656aca649cca55d6b18740a19b2", "http://creativecommons.org/licenses/by/4.0/"], "Porsche|911 Turbo 930": ["porsche-930", "FREE 1975 Porsche 911 (930) Turbo", "Lionsharp Studios", "CC-BY-4.0", "https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e", "http://creativecommons.org/licenses/by/4.0/"], "Porsche|911 991": ["porsche-911-4s", "(FREE) Porsche 911 Carrera 4S", "Karol Miklas", "CC-BY-SA-4.0", "https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf", "http://creativecommons.org/licenses/by-sa/4.0/"]};
let viewer, box, info;
window.car3dShow = async key => {
  const stage = document.getElementById('cstagebox'), old = document.getElementById('cbig'), m = MODELS[key];
  if (!box) { box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0;z-index:2'; info = document.createElement('p'); info.style.cssText = 'font-size:11px;opacity:.75;margin:4px 16px;text-align:center'; stage.append(box); stage.after(info); }
  const off = () => { box.hidden = true; old.style.visibility = ''; viewer?.stop(); };
  info.textContent = '';
  if (!m) return off();
  try {
    if (!viewer) { viewer = createViewer(box); document.getElementById('creset')?.addEventListener('click', () => viewer.reset()); document.getElementById('cauto')?.addEventListener('click', () => viewer.turn()); }
    box.hidden = false; old.style.visibility = 'hidden'; viewer.start(); info.textContent = 'Chargement du modèle…';
    if (!await viewer.load(m[0] + '.glb', f => info.textContent = 'Chargement ' + Math.round(f * 100) + ' %')) return;
    info.textContent = '';
    const link = (t, h) => { const a = document.createElement('a'); a.textContent = t; a.href = h; a.target = '_blank'; a.rel = 'noopener'; return a; };
    info.append(link('« ' + m[1] + ' »', m[4]), ' par ' + m[2] + ' · ', link(m[3], m[5]), ' · fichier optimisé, rendu adapté');
  } catch (e) { console.warn(e); off(); info.textContent = ''; }
};
