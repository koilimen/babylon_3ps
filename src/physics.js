// Чистая логика движения и гравитации. Работает с простыми объектами {x, y, z}
// (совместимо с BABYLON.Vector3), не импортирует Babylon — поэтому полностью тестируема.

// Горизонтальный (y = 0) единичный вектор «вперёд» от точки `from` к точке `to`.
// Если точки совпадают по горизонтали, возвращает нулевой вектор — без NaN.
export function horizontalForward(from, to, out = { x: 0, y: 0, z: 0 }) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const len = Math.hypot(dx, dz);
    if (len === 0) {
        out.x = 0;
        out.y = 0;
        out.z = 0;
        return out;
    }
    out.x = dx / len;
    out.y = 0;
    out.z = dz / len;
    return out;
}

// Складывает направление движения из нажатых клавиш относительно вектора `forward`,
// нормализует (равная скорость по диагонали) и масштабирует на `distance` (= speed * dt).
// Возвращает { x, z, angle, moved }; `moved` = false, если движения нет (без NaN).
export function computeMovement(forward, keys, distance, out = { x: 0, z: 0, angle: 0, moved: false }) {
    // «Влево» — поворот forward на 90° вокруг вертикальной оси.
    const leftX = -forward.z;
    const leftZ = forward.x;

    let dx = 0;
    let dz = 0;
    if (keys.forward) { dx += forward.x; dz += forward.z; }
    if (keys.backward) { dx -= forward.x; dz -= forward.z; }
    if (keys.left) { dx += leftX; dz += leftZ; }
    if (keys.right) { dx -= leftX; dz -= leftZ; }

    const len = Math.hypot(dx, dz);
    if (len === 0) {
        out.x = 0;
        out.z = 0;
        out.moved = false;
        return out;
    }
    out.x = (dx / len) * distance;
    out.z = (dz / len) * distance;
    out.angle = Math.atan2(out.x, out.z);
    out.moved = true;
    return out;
}

// Интегрирование вертикальной скорости под действием гравитации за шаг dt.
export function applyGravity(velocityY, gravity, dt) {
    return velocityY - gravity * dt;
}
