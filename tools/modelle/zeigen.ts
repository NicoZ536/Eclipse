/** Prüfseite zu zeigen.mjs: rendert eine GLB aus festen Winkeln */
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Drehung und Neigung der Kamera (rad), Vergrößerung, angeschaute Höhe als Anteil */
export type Angle = [yaw: number, pitch: number, zoom: number, height: number];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function show(base64: string, angles: Angle[], size: number): Promise<string[]> {
  const gltf = await loader.parseAsync(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer, ''), scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#ffffff', 1.4);
  scene.background = new THREE.Color('#d8d4cc'); scene.add(new THREE.HemisphereLight('#ffffff', '#9a9088', 2.4), sun, gltf.scene);
  const box = new THREE.Box3().setFromObject(gltf.scene), middle = box.getCenter(new THREE.Vector3()), span = box.getSize(new THREE.Vector3());
  renderer.setSize(size, size);
  return angles.map(([yaw, pitch, zoom, height]) => {
    const camera = new THREE.PerspectiveCamera(24, 1, 0.01, 100), target = middle.clone().setY(box.min.y + span.y * height), distance = span.length() / 2 / Math.sin(THREE.MathUtils.degToRad(12)) / zoom;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(target); camera.lookAt(target);
    sun.position.copy(camera.position).add(new THREE.Vector3(1, 2, 0.5)); renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  });
}
Object.assign(window, { show });
