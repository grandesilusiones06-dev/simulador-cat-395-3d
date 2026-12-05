const container = document.getElementById('threeContainer');
const canvas3d = document.createElement('canvas');
canvas3d.style.width = '100%';
canvas3d.style.height = '100%';
canvas3d.style.display = 'block';
container.appendChild(canvas3d);
const ctx3 = canvas3d.getContext('2d');

let isFirstPerson = true;
let camYaw = 0.55, camPitch = 0.28, camZoom = 1.0;
let isDragging = false, prevM = { x: 0, y: 0 };

// Simular objeto 'camera' y 'renderer' para compatibilidad con circuito.js
const camera = { aspect: 1, updateProjectionMatrix() {} };
const renderer = {
    setSize(w, h) { canvas3d.width = w; canvas3d.height = h; },
    render() { draw3DWorld(); }
};
const scene = {};

// Rotación 360° con el mouse en vista exterior
container.addEventListener('mousedown', (e) => { isDragging = true; prevM = { x: e.clientX, y: e.clientY }; });
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
    if (!isDragging || isFirstPerson) return;
    camYaw -= (e.clientX - prevM.x) * 0.008;
    camPitch = Math.max(0.08, Math.min(0.85, camPitch + (e.clientY - prevM.y) * 0.006));
    prevM = { x: e.clientX, y: e.clientY };
});
container.addEventListener('wheel', (e) => {
    if (!isFirstPerson) camZoom = Math.max(0.6, Math.min(1.8, camZoom - e.deltaY * 0.001));
});

function toggleCameraView() {
    isFirstPerson = !isFirstPerson;
    const cabLayer = document.getElementById('cabFrameLayer');
    const btn = document.getElementById('btnCam');
    if (isFirstPerson) {
        cabLayer.style.opacity = '1';
        btn.innerHTML = '🎥<br>CABINA';
    } else {
        cabLayer.style.opacity = '0';
        btn.innerHTML = '🎥<br>EXT 3D';
    }
}

// Estado articulado de la máquina (actualizado desde circuito.js)
const THREE = { MathUtils: { degToRad: (d) => d * Math.PI / 180 } };
const excavatorGroup = { position: { x: 0 } };
const upperHouse = { rotation: { y: 0 } };
const boomPivot = { rotation: { z: 0 } };
const boomCylGroup = { rotation: { z: 0 } };
const stickPivot = { rotation: { z: 0 } };
const bucketPivot = { rotation: { z: 0 } };

// Proyector 3D Perspectiva Real (X, Y, Z -> Pantalla 2D)
function project3D(x, y, z, w, h) {
    // Rotación Y (órbita) y X (inclinación)
    const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw);
    let rx = x * cosY - z * sinY;
    let rz = x * sinY + z * cosY;

    const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
    let ry = y * cosP - rz * sinP;
    rz = y * sinP + rz * cosP;

    const fov = 560 * camZoom;
    const dist = 16 + rz;
    const scale = fov / Math.max(2, dist);
    return {
        x: w * 0.45 + rx * scale,
        y: h * 0.65 - ry * scale,
        s: scale
    };
}

function drawBox3D(cx, cy, cz, sx, sy, sz, colorTop, colorFront, colorSide, w, h) {
    const hw = sx / 2, hh = sy / 2, hd = sz / 2;
    const pts = [
        project3D(cx - hw, cy + hh, cz - hd, w, h), // 0: top-back-left
        project3D(cx + hw, cy + hh, cz - hd, w, h), // 1: top-back-right
        project3D(cx + hw, cy + hh, cz + hd, w, h), // 2: top-front-right
        project3D(cx - hw, cy + hh, cz + hd, w, h), // 3: top-front-left
        project3D(cx - hw, cy - hh, cz + hd, w, h), // 4: bot-front-left
        project3D(cx + hw, cy - hh, cz + hd, w, h), // 5: bot-front-right
        project3D(cx + hw, cy - hh, cz - hd, w, h)  // 6: bot-back-right
    ];

    // Cara Frontal
    ctx3.fillStyle = colorFront; ctx3.strokeStyle = '#111827'; ctx3.lineWidth = 1.2;
    ctx3.beginPath(); ctx3.moveTo(pts[3].x, pts[3].y); ctx3.lineTo(pts[2].x, pts[2].y);
    ctx3.lineTo(pts[5].x, pts[5].y); ctx3.lineTo(pts[4].x, pts[4].y); ctx3.closePath(); ctx3.fill(); ctx3.stroke();

    // Cara Lateral Derecha
    ctx3.fillStyle = colorSide;
    ctx3.beginPath(); ctx3.moveTo(pts[2].x, pts[2].y); ctx3.lineTo(pts[1].x, pts[1].y);
    ctx3.lineTo(pts[6].x, pts[6].y); ctx3.lineTo(pts[5].x, pts[5].y); ctx3.closePath(); ctx3.fill(); ctx3.stroke();

    // Cara Superior
    ctx3.fillStyle = colorTop;
    ctx3.beginPath(); ctx3.moveTo(pts[0].x, pts[0].y); ctx3.lineTo(pts[1].x, pts[1].y);
    ctx3.lineTo(pts[2].x, pts[2].y); ctx3.lineTo(pts[3].x, pts[3].y); ctx3.closePath(); ctx3.fill(); ctx3.stroke();
}

function draw3DWorld() {
    const w = canvas3d.width, h = canvas3d.height;
    ctx3.clearRect(0, 0, w, h);

    // 1. Cielo luminoso y horizonte de obra minera
    const sky = ctx3.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#38bdf8');
    sky.addColorStop(0.7, '#bae6fd');
    sky.addColorStop(1, '#fef3c7');
    ctx3.fillStyle = sky; ctx3.fillRect(0, 0, w, h);

    // Montañas y edificios de obra al fondo
    ctx3.fillStyle = '#94a3b8';
    ctx3.beginPath(); ctx3.moveTo(0, h*0.52); ctx3.lineTo(w*0.25, h*0.36); ctx3.lineTo(w*0.55, h*0.46); ctx3.lineTo(w*0.85, h*0.32); ctx3.lineTo(w, h*0.44); ctx3.lineTo(w, h*0.6); ctx3.lineTo(0, h*0.6); ctx3.fill();

    // Suelo de tierra excavada
    const ground = ctx3.createLinearGradient(0, h * 0.48, 0, h);
    ground.addColorStop(0, '#a17c50');
    ground.addColorStop(1, '#5c4326');
    ctx3.fillStyle = ground; ctx3.fillRect(0, h * 0.48, w, h * 0.52);

    const boomDeg = (boomPivot.rotation.z * 180 / Math.PI) - 26;
    const stickDeg = -(stickPivot.rotation.z * 180 / Math.PI) - 64;
    const bucketDeg = -(bucketPivot.rotation.z * 180 / Math.PI) - 42;
    const swingDeg = -(upperHouse.rotation.y * 180 / Math.PI);
    const driveX = excavatorGroup.position.x;

    if (isFirstPerson) {
        // ======================================================
        // MODO 1: VISTA DESDE ADENTRO DE LA CABINA (1RA PERSONA)
        // ======================================================
        // Carretera, zanja, tubería y volquete rojo afuera
        ctx3.fillStyle = '#334155';
        ctx3.beginPath(); ctx3.moveTo(w*0.65, h*0.48); ctx3.lineTo(w, h*0.58); ctx3.lineTo(w, h*0.75); ctx3.lineTo(w*0.52, h*0.48); ctx3.fill();

        // Volquete rojo a la derecha
        ctx3.fillStyle = '#b91c1c'; ctx3.strokeStyle = '#111'; ctx3.lineWidth = 2;
        ctx3.fillRect(w*0.66, h*0.44, 150, 62); ctx3.strokeRect(w*0.66, h*0.44, 150, 62);
        ctx3.fillStyle = '#78350f';
        ctx3.beginPath(); ctx3.ellipse(w*0.66 + 75, h*0.44, 70, 14, 0, Math.PI, 0); ctx3.fill();

        // Zanja excavada y tubería de concreto al centro
        ctx3.fillStyle = '#4a3520';
        ctx3.beginPath(); ctx3.ellipse(w*0.45, h*0.64, 160, 42, 0, 0, Math.PI*2); ctx3.fill();
        ctx3.fillStyle = '#94a3b8'; ctx3.strokeStyle = '#334155';
        ctx3.beginPath(); ctx3.roundRect(w*0.36, h*0.59, 135, 32, 14); ctx3.fill(); ctx3.stroke();

        // Capó lateral derecho amarillo CAT
        ctx3.fillStyle = '#FFCD11'; ctx3.strokeStyle = '#111'; ctx3.lineWidth = 2;
        ctx3.beginPath(); ctx3.moveTo(w*0.58, h); ctx3.lineTo(w*0.62, h*0.68); ctx3.lineTo(w*0.78, h*0.72); ctx3.lineTo(w*0.78, h); ctx3.closePath(); ctx3.fill(); ctx3.stroke();

        // BRAZO ARTICULADO CAT 395 VISTO DESDE LA VENTANA DE CABINA
        ctx3.save();
        ctx3.translate(w * 0.56 + swingDeg * 1.4, h * 0.78);
        const bRad = (-36 - boomDeg) * Math.PI / 180;
        ctx3.rotate(bRad);

        // Pluma robusta amarilla
        const bGrad = ctx3.createLinearGradient(0, -25, 0, 25);
        bGrad.addColorStop(0, '#ffe047'); bGrad.addColorStop(1, '#c99a00');
        ctx3.fillStyle = bGrad; ctx3.strokeStyle = '#111'; ctx3.lineWidth = 2.5;
        ctx3.beginPath(); ctx3.moveTo(0, -22); ctx3.lineTo(170, -32); ctx3.lineTo(310, -15); ctx3.lineTo(310, 15); ctx3.lineTo(170, 12); ctx3.lineTo(0, 24); ctx3.closePath(); ctx3.fill(); ctx3.stroke();
        ctx3.fillStyle = '#111'; ctx3.font = '900 18px Chakra Petch'; ctx3.fillText('CAT', 135, -4);

        // Cilindros Azules (3 y 48) + vástago cromado
        ctx3.fillStyle = '#1d4ed8'; ctx3.fillRect(25, 16, 125, 18); ctx3.strokeRect(25, 16, 125, 18);
        const rodLen = 58 + boomDeg * 0.9;
        ctx3.fillStyle = '#f8fafc'; ctx3.fillRect(150, 19, rodLen, 11); ctx3.strokeRect(150, 19, rodLen, 11);

        // Brazo (Stick)
        ctx3.translate(310, 0);
        ctx3.rotate((76 + stickDeg) * Math.PI / 180);
        ctx3.fillStyle = '#2563eb'; ctx3.fillRect(-130, -38, 105, 14); ctx3.strokeRect(-130, -38, 105, 14);
        ctx3.fillStyle = '#f8fafc'; ctx3.fillRect(-25, -35, 38 + stickDeg * 0.4, 8);
        ctx3.fillStyle = bGrad;
        ctx3.beginPath(); ctx3.moveTo(-24, -16); ctx3.lineTo(205, -9); ctx3.lineTo(205, 9); ctx3.lineTo(-24, 16); ctx3.closePath(); ctx3.fill(); ctx3.stroke();

        // Cucharón con tierra
        ctx3.translate(205, 0);
        ctx3.rotate((36 + bucketDeg) * Math.PI / 180);
        ctx3.fillStyle = '#1f2937'; ctx3.strokeStyle = '#FFCD11'; ctx3.lineWidth = 2;
        ctx3.beginPath(); ctx3.moveTo(0, 0); ctx3.lineTo(48, 8); ctx3.quadraticCurveTo(68, 48, 26, 62); ctx3.lineTo(-10, 38); ctx3.closePath(); ctx3.fill(); ctx3.stroke();
        ctx3.restore();

    } else {
        // ======================================================
        // MODO 2: EXCAVADORA 3D EXTERIOR COMPLETA (360° CON MOUSE)
        // ======================================================
        // Grilla 3D en el suelo
        ctx3.strokeStyle = 'rgba(255, 205, 17, 0.25)'; ctx3.lineWidth = 1;
        for (let i = -8; i <= 8; i += 2) {
            const p1 = project3D(i, 0, -8, w, h), p2 = project3D(i, 0, 8, w, h);
            ctx3.beginPath(); ctx3.moveTo(p1.x, p1.y); ctx3.lineTo(p2.x, p2.y); ctx3.stroke();
            const p3 = project3D(-8, 0, i, w, h), p4 = project3D(8, 0, i, w, h);
            ctx3.beginPath(); ctx3.moveTo(p3.x, p3.y); ctx3.lineTo(p4.x, p4.y); ctx3.stroke();
        }

        // Orugas 3D Izquierda y Derecha
        drawBox3D(driveX, 0.45, -1.5, 5.4, 0.85, 0.9, '#334155', '#181a1f', '#0f172a', w, h);
        drawBox3D(driveX, 0.45, 1.5, 5.4, 0.85, 0.9, '#334155', '#181a1f', '#0f172a', w, h);

        // Chasis Superior Amarillo CAT 395 + Contrapeso + Cabina con Operador
