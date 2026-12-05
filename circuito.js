const isoC = document.getElementById('isoCanvas');
const ictx = isoC.getContext('2d');
let tick = 0, engineOn = true, locked = false, autoMode = false, rpm = 1800, isAccel = false, isBrake = false;
let prevBoom = 0, boomState = 'HOLD', holdTimer = 0;

function resizeAll() {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    isoC.width = isoC.parentElement.clientWidth;
    isoC.height = isoC.parentElement.clientHeight;
}
window.addEventListener('resize', resizeAll);
resizeAll();

function toggleEngine() {
    engineOn = !engineOn;
    const b = document.getElementById('btnEngine');
    b.classList.toggle('active', engineOn);
    document.getElementById('tabState').innerText = engineOn ? '● ON' : '○ OFF';
    document.getElementById('tabState').style.color = engineOn ? '#22c55e' : '#ef4444';
    if (!engineOn) autoMode = false;
}

function toggleLock() {
    locked = !locked;
    const b = document.getElementById('btnLock');
    b.classList.toggle('locked', locked);
    b.innerText = locked ? '🔒' : '🔑';
    if (locked) autoMode = false;
}

function toggleAuto() {
    if (!engineOn || locked) return;
    autoMode = !autoMode;
    document.getElementById('btnAuto').classList.toggle('active', autoMode);
}

function setAccel(s) { isAccel = s; document.getElementById('btnAccel').classList.toggle('pressed', s); }
function setBrake(s) { isBrake = s; document.getElementById('btnBrake').classList.toggle('pressed', s); }

function presetMove(dir) {
    if (!engineOn || locked) return;
    autoMode = false;
    const b = document.getElementById('levBoom');
    const bk = document.getElementById('levBucket');
    if (dir === 'UP') b.value = Math.min(38, parseFloat(b.value) + 12);
    if (dir === 'DOWN') b.value = Math.max(-22, parseFloat(b.value) - 12);
    if (dir === 'CURL') bk.value = Math.min(45, parseFloat(bk.value) + 15);
    if (dir === 'DUMP') bk.value = Math.max(-45, parseFloat(bk.value) - 15);
}

function resetAll() {
    autoMode = false;
    ['levBoom','levStick','levBucket','levSwing','levTravelL','levTravelR'].forEach(id => document.getElementById(id).value = 0);
}

function drawPipe(ctx, pts, color, active, rev = false, w = 2) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    if (active) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]);
        ctx.lineDashOffset = rev ? tick * 1.4 : -tick * 1.4; ctx.stroke();
    }
    ctx.restore();
}

function drawSpool(ctx, x, y, w, h, label, active, dir) {
    ctx.save(); const dy = dir * 4;
    ctx.fillStyle = active ? '#fef08a' : '#ffffff'; ctx.strokeStyle = active ? '#d97706' : '#475569';
    ctx.lineWidth = active ? 1.5 : 1; ctx.fillRect(x, y + dy, w, h); ctx.strokeRect(x, y + dy, w, h);
    ctx.save(); ctx.translate(x - 2, y + h/2); ctx.rotate(-Math.PI/2);
    ctx.fillStyle = active ? '#dc2626' : '#334155'; ctx.font = 'bold 6px Inter'; ctx.textAlign = 'center';
    ctx.fillText(label, 0, 0); ctx.restore(); ctx.restore();
}

function drawFullCircuitMonitor(action, boomDeg) {
    const w = isoC.width, h = isoC.height;
    ictx.clearRect(0, 0, w, h);
    const cRed = '#ef4444', cBlue = '#0ea5e9', cGreen = '#84cc16';
    const isUp = action === 'BOOM_UP', isDown = action === 'BOOM_DOWN';
    const isStick = action === 'STICK', isBucket = action === 'BUCKET', isTravel = action === 'TRAVEL';
    const isMoving = action !== 'NEUTRO';

    const bx = w * 0.1, by = h * 0.34, bw = w * 0.82, bh = h * 0.58;
    ictx.fillStyle = '#f8fafc'; ictx.strokeStyle = '#64748b'; ictx.lineWidth = 1.2;
    ictx.setLineDash([4, 2]); ictx.strokeRect(bx, by, bw, bh); ictx.setLineDash([]);

    const p1Y = by + bh * 0.25, tankY = by + bh * 0.48, p2Y = by + bh * 0.74;
    drawPipe(ictx, [[bx + bw + 14, p1Y], [bx + 6, p1Y]], isMoving ? cRed : cBlue, isMoving);
    drawPipe(ictx, [[bx + 6, tankY], [bx + bw + 6, tankY]], cBlue, isMoving, true, 1.5);
    drawPipe(ictx, [[bx + bw + 14, p2Y], [bx + 6, p2Y]], (isUp || isStick || isTravel) ? cRed : cBlue, isUp || isStick || isTravel);

    const spW = 11, spH = bh * 0.32;
    [{ n: 'STICK2', x: bx + bw*0.24, a: isStick, d: -1 }, { n: 'BCKT1', x: bx + bw*0.46, a: isBucket, d: -1 }, { n: 'BOOM1', x: bx + bw*0.66, a: isUp || isDown, d: isUp ? -1 : 1 }, { n: 'TRVL R', x: bx + bw*0.84, a: isTravel, d: 1 }].forEach(s => drawSpool(ictx, s.x, by + bh*0.08, spW, spH, s.n, s.a, s.a ? s.d : 0));
    [{ n: 'STICK1', x: bx + bw*0.24, a: isStick, d: -1 }, { n: 'BOOM2', x: bx + bw*0.66, a: isUp, d: -1 }, { n: 'BCKT2', x: bx + bw*0.84, a: isBucket, d: -1 }].forEach(s => drawSpool(ictx, s.x, by + bh*0.56, spW, spH, s.n, s.a, s.a ? s.d : 0));

    const boomX = bx + bw * 0.66;
    ictx.fillStyle = isDown ? '#FFCD11' : cGreen;
    ictx.fillRect(boomX - 20, by + 6, 17, 9); ictx.strokeRect(boomX - 20, by + 6, 17, 9);

    const headC = isUp ? cRed : (isDown ? cBlue : cGreen);
    const rodC = isDown ? cRed : (isUp ? cBlue : cGreen);
    const cylY = by - 38, cylH = 26, cylW = 11, c3X = boomX - 28, c48X = boomX + 20;
    const boomNorm = (boomDeg + 22) / 60;

    drawPipe(ictx, [[boomX + 3, by + bh*0.08], [boomX + 3, by - 10], [c3X + 5, by - 10], [c3X + 5, cylY + 6]], rodC, isUp || isDown, isUp);
    drawPipe(ictx, [[boomX + 8, by + bh*0.08], [boomX + 8, by - 5], [c48X + 5, by - 5], [c48X + 5, cylY + 20]], headC, isUp || isDown, isDown);

    [{ x: c3X, t: '3' }, { x: c48X, t: '48' }].forEach(c => {
        ictx.fillStyle = '#fff'; ictx.strokeStyle = '#0f172a'; ictx.lineWidth = 1.1;
        ictx.fillRect(c.x, cylY, cylW, cylH); ictx.strokeRect(c.x, cylY, cylW, cylH);
        const pY = cylY + cylH * (0.68 - boomNorm * 0.45);
        ictx.fillStyle = rodC; ictx.fillRect(c.x + 1, cylY + 1, cylW - 2, pY - cylY - 1);
        ictx.fillStyle = headC; ictx.fillRect(c.x + 1, pY + 3, cylW - 2, (cylY + cylH) - (pY + 3) - 1);
        const rL = 5 + boomNorm * 10;
        ictx.fillStyle = '#cbd5e1'; ictx.fillRect(c.x + 3.5, cylY - rL, 4, rL); ictx.strokeRect(c.x + 3.5, cylY - rL, 4, rL);
        ictx.fillStyle = '#0f172a'; ictx.font = 'bold 7px Inter'; ictx.fillText(c.t, c.x + 2, cylY - rL - 2);
    });
}

function animate() {
    requestAnimationFrame(animate);
    tick++;

    if (!engineOn) rpm = Math.max(0, rpm - 25);
    else if (isAccel) rpm = Math.min(2100, rpm + 12);
    else if (isBrake) rpm = Math.max(900, rpm - 18);
    else rpm = rpm > 1800 ? rpm - 5 : (rpm < 1800 ? rpm + 5 : 1800);

    document.getElementById('valRpm').innerText = Math.round(rpm) + ' RPM';

    if (autoMode && engineOn && !locked) {
        document.getElementById('levBoom').value = (Math.sin(tick * 0.035) * 24 + 8).toFixed(1);
    }

    const canMove = engineOn && !locked && !isBrake;
    const boomDeg = canMove ? parseFloat(document.getElementById('levBoom').value) : prevBoom;
    const stickDeg = canMove ? parseFloat(document.getElementById('levStick').value) : 0;
    const bucketDeg = canMove ? parseFloat(document.getElementById('levBucket').value) : 0;
    const swingDeg = canMove ? parseFloat(document.getElementById('levSwing').value) : 0;
    const driveX = canMove ? (parseFloat(document.getElementById('levTravelL').value) + parseFloat(document.getElementById('levTravelR').value)) * 0.5 : 0;

    excavatorGroup.position.x = driveX;
    upperHouse.rotation.y = THREE.MathUtils.degToRad(-swingDeg);
    boomPivot.rotation.z = THREE.MathUtils.degToRad(26 + boomDeg);
    boomCylGroup.rotation.z = THREE.MathUtils.degToRad(32 + boomDeg * 0.85);
    stickPivot.rotation.z = THREE.MathUtils.degToRad(-64 - stickDeg);
    bucketPivot.rotation.z = THREE.MathUtils.degToRad(-42 - bucketDeg);

    let action = 'NEUTRO';
    if (canMove) {
        if (boomDeg - prevBoom > 0.08) { boomState = 'UP'; holdTimer = 14; }
        else if (prevBoom - boomDeg > 0.08) { boomState = 'DOWN'; holdTimer = 14; }
        else if (holdTimer > 0) holdTimer--; else boomState = 'HOLD';
        if (boomState === 'UP') action = 'BOOM_UP'; else if (boomState === 'DOWN') action = 'BOOM_DOWN';
        else if (Math.abs(stickDeg) > 3) action = 'STICK'; else if (Math.abs(bucketDeg) > 3) action = 'BUCKET'; else if (Math.abs(driveX) > 0.3) action = 'TRAVEL';
    }
    prevBoom = boomDeg;

    const logic = document.getElementById('logicBar');
    const title = document.getElementById('topActionTitle');
    const pBar = document.getElementById('pressureBar');

    if (action === 'BOOM_UP') {
        const p = Math.round(215 + (rpm / 2100) * 135);
        document.getElementById('valA2').innerText = p + ' bar'; document.getElementById('valB2').innerText = '18 bar';
        document.getElementById('valBdrv').innerText = 'CONFLUENCIA P1+P2';
        title.innerText = 'ELEVANDO PLUMA — ALTA PRESIÓN A2 (' + p + ' BAR)'; pBar.style.width = '92%';
        logic.innerHTML = '<b>Subiendo Pluma:</b> P1 + P2 → Carretes BOOM(1/2) → Puerto <b>A2</b> extiende cilindros (3 y 48).';
    } else if (action === 'BOOM_DOWN') {
        document.getElementById('valA2').innerText = '24 bar'; document.getElementById('valB2').innerText = '135 bar';
        document.getElementById('valBdrv').innerText = 'BDRV ABIERTA';
        title.innerText = 'BAJANDO PLUMA — VÁLVULA BDRV ABIERTA'; pBar.style.width = '55%';
        logic.innerHTML = '<b>Bajando Pluma:</b> Válvula <b>BDRV</b> abre retorno de <b>A2</b> mientras <b>B2</b> baja la pluma.';
    } else if (action !== 'NEUTRO') {
        title.innerText = 'CIRCUITO ACTIVO: ' + action; pBar.style.width = '68%';
    } else {
        document.getElementById('valA2').innerText = '85 bar'; document.getElementById('valB2').innerText = '32 bar';
        document.getElementById('valBdrv').innerText = 'BDRV CERRADA';
        title.innerText = 'SISTEMA HIDRÁULICO CAT 395 — NEUTRO'; pBar.style.width = '20%';
    }

    drawFullCircuitMonitor(action, boomDeg);
    controls.update();
    renderer.render(scene, camera);
}
animate();
