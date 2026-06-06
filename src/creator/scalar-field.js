// Скалярное поле существа из метаболов вдоль костей (капсульные сегменты между
// соседними суставами). Чистый модуль без Babylon. Поверхность — там, где
// поле = isolevel (по умолчанию 1). Ядро метабола: (r^2)/(d^2) — классическое,
// высоко у оси кости, спадает с расстоянием; радиус r интерполируется вдоль кости.

const EPS = 1e-4;

// Параметр ближайшей точки отрезка AB к точке P, зажатый в [0, 1].
function closestT(px, py, pz, ax, ay, az, bx, by, bz) {
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const denom = abx * abx + aby * aby + abz * abz;
    if (denom === 0) return 0;
    let t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / denom;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    return t;
}

// Значение поля в точке (x, y, z) для модели существа.
export function fieldAt(x, y, z, model) {
    const j = model.joints;
    if (j.length === 0) return 0;

    if (j.length === 1) {
        const dx = x - j[0].x;
        const dy = y - j[0].y;
        const dz = z - j[0].z;
        const d2 = dx * dx + dy * dy + dz * dz;
        return (j[0].radius * j[0].radius) / (d2 + EPS);
    }

    let sum = 0;
    for (let i = 0; i < j.length - 1; i++) {
        const a = j[i];
        const b = j[i + 1];
        const t = closestT(x, y, z, a.x, a.y, a.z, b.x, b.y, b.z);
        const cx = a.x + t * (b.x - a.x);
        const cy = a.y + t * (b.y - a.y);
        const cz = a.z + t * (b.z - a.z);
        const dx = x - cx;
        const dy = y - cy;
        const dz = z - cz;
        const d2 = dx * dx + dy * dy + dz * dz;
        const r = a.radius + t * (b.radius - a.radius);
        sum += (r * r) / (d2 + EPS);
    }
    return sum;
}

// Ограничивающий бокс поля: суставы ± radius * k, чтобы внутри гарантированно
// был «воздух» вокруг поверхности (иначе marching cubes не замкнёт меш).
export function fieldBounds(model, k = 2.0) {
    const j = model.joints;
    if (j.length === 0) {
        return { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } };
    }
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const p of j) {
        const pad = p.radius * k;
        minX = Math.min(minX, p.x - pad);
        minY = Math.min(minY, p.y - pad);
        minZ = Math.min(minZ, p.z - pad);
        maxX = Math.max(maxX, p.x + pad);
        maxY = Math.max(maxY, p.y + pad);
        maxZ = Math.max(maxZ, p.z + pad);
    }
    return { min: { x: minX, y: minY, z: minZ }, max: { x: maxX, y: maxY, z: maxZ } };
}
