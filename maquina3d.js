const container = document.getElementById('threeContainer');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.FogExp2(0xcbd5e1, 0.011);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 180);
camera.position.set(1.1, 3.1, 1.25);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// Control de cámara orbital 360° nativo (sin librerías externas)
let camTarget = new THREE.Vector3(6.5, 2.2, -0.3);
let isDragging = false, prevMouse = { x: 0, y: 0 }, camAngle = 0, camPitch = 0.25, camDist = 14;
let isFirstPerson = true;

container.addEventListener('mousedown', (e) => { isDragging = true; prevMouse = { x: e.clientX, y: e.clientY }; });
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
    if (!isDragging || isFirstPerson) return;
    camAngle -= (e.clientX - prevMouse.x) * 0.008;
    camPitch = Math.max(0.1, Math.min(1.2, camPitch + (e.clientY - prevMouse.y) * 0.008));
    prevMouse = { x: e.clientX, y: e.clientY };
});
container.addEventListener('wheel', (e) => {
    if (!isFirstPerson) camDist = Math.max(6, Math.min(24, camDist + e.deltaY * 0.01));
});

function updateCamera() {
    if (isFirstPerson) {
        camera.position.set(1.1, 3.1, 1.25);
        camera.lookAt(6.5, 2.2, -0.3);
    } else {
        camera.position.set(
            camTarget.x + Math.sin(camAngle) * Math.cos(camPitch) * camDist,
            camTarget.y + Math.sin(camPitch) * camDist,
            camTarget.z + Math.cos(camAngle) * Math.cos(camPitch) * camDist
        );
        camera.lookAt(camTarget);
    }
}

scene.add(new THREE.HemisphereLight(0xffffff, 0x6b533b, 0.95));
const sunLight = new THREE.DirectionalLight(0xfff5e0, 1.4);
sunLight.position.set(22, 32, 18);
scene.add(sunLight);

// Suelo, carretera, zanja y volquete
const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: 0x8c6d46, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 8), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -3.5);
scene.add(road);

const trench = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 3.5), new THREE.MeshStandardMaterial({ color: 0x4a3520 }));
trench.position.set(7.5, 0.03, 1.5);
scene.add(trench);

const pipeConcrete = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 4.2, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 }));
pipeConcrete.rotation.z = Math.PI / 2; pipeConcrete.position.set(8.2, 0.65, 1.6);
scene.add(pipeConcrete);

const truckBed = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.6, 2.6), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 }));
truckBed.position.set(8.0, 1.6, -4.2);
scene.add(truckBed);

const matCatYellow = new THREE.MeshStandardMaterial({ color: 0xFFCD11, metalness: 0.35, roughness: 0.35 });
const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x181a1f, metalness: 0.6, roughness: 0.4 });
const matHydBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.5, roughness: 0.25 });
const matChrome = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.9, roughness: 0.1 });
const matGlass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });

const excavatorGroup = new THREE.Group();
scene.add(excavatorGroup);

[-1.45, 1.45].forEach(zPos => {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 0.95), matDarkSteel);
    belt.position.set(0, 0.425, zPos); excavatorGroup.add(belt);
    [-2.4, 2.4].forEach(xPos => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.98, 20), matCatYellow);
        wheel.rotation.x = Math.PI / 2; wheel.position.set(xPos, 0.425, zPos); excavatorGroup.add(wheel);
    });
});

const upperHouse = new THREE.Group();
upperHouse.position.set(0, 0.95, 0);
excavatorGroup.add(upperHouse);

const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.45, 2.9), matCatYellow);
bodyMesh.position.set(-0.4, 0.75, 0); upperHouse.add(bodyMesh);
const cw = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.55, 2.95), matDarkSteel);
cw.position.set(-2.3, 0.8, 0); upperHouse.add(cw);
const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.2), matDarkSteel);
cabFrame.position.set(0.95, 1.3, 0.85); upperHouse.add(cabFrame);
const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.83, 1.3, 1.23), matGlass);
cabGlass.position.set(0.95, 1.4, 0.85); upperHouse.add(cabGlass);

const opTorso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.35), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
opTorso.position.set(0.9, 1.25, 0.85); upperHouse.add(opTorso);
const opHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), matCatYellow);
opHelmet.position.set(0.9, 1.72, 0.85); upperHouse.add(opHelmet);

const boomPivot = new THREE.Group();
boomPivot.position.set(1.2, 1.2, -0.2); upperHouse.add(boomPivot);
const boomMesh = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.68, 0.65), matCatYellow);
boomMesh.position.set(2.6, 0.22, 0); boomPivot.add(boomMesh);

const boomCylGroup = new THREE.Group();
boomCylGroup.position.set(0.3, -0.4, 0); upperHouse.add(boomCylGroup);
[-0.45, 0.45].forEach(z => {
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.4, 16), matHydBlue);
    cb.rotation.z = -Math.PI / 2; cb.position.set(1.2, 0, z); boomCylGroup.add(cb);
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 2.3, 16), matChrome);
    cr.rotation.z = -Math.PI / 2; cr.position.set(2.7, 0, z); boomCylGroup.add(cr);
});

const stickPivot = new THREE.Group();
stickPivot.position.set(5.2, 0.22, 0); boomPivot.add(stickPivot);
const stickMesh = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.48, 0.48), matCatYellow);
stickMesh.position.set(1.45, -0.1, 0); stickPivot.add(stickMesh);
const stickCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.1, 16), matHydBlue);
stickCyl.rotation.z = -Math.PI / 2; stickCyl.position.set(3.3, 0.85, 0); boomPivot.add(stickCyl);

const bucketPivot = new THREE.Group();
bucketPivot.position.set(3.2, -0.1, 0); stickPivot.add(bucketPivot);
const bucketMesh = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.2), matDarkSteel);
bucketMesh.position.set(0.45, -0.35, 0); bucketPivot.add(bucketMesh);
const bucketCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.7, 16), matHydBlue);
bucketCyl.rotation.z = -Math.PI / 2; bucketCyl.position.set(1.4, 0.42, 0); stickPivot.add(bucketCyl);

function toggleCameraView() {
    isFirstPerson = !isFirstPerson;
    const cabLayer = document.getElementById('cabFrameLayer');
    const btn = document.getElementById('btnCam');
    if (isFirstPerson) {
        cabLayer.style.opacity = '1'; btn.innerHTML = '🎥<br>CABINA';
        camTarget.set(6.5, 2.2, -0.3);
    } else {
        cabLayer.style.opacity = '0'; btn.innerHTML = '🎥<br>EXT 3D';
        camTarget.set(2.0, 2.2, 0); camAngle = 0.7;
    }
}
