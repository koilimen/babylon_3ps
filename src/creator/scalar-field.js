// Скалярное поле существа из метаболов вдоль всех костей (позвоночник, голова,
// конечности) — капсульные сегменты между соседними суставами. Рот — вычитающий
// сегмент (карман-впадина). Чистый модуль без Babylon. Поверхность — там, где
// поле = isolevel. Ядро метабола: (r^2)/(d^2), радиус r интерполируется вдоль кости.
//
// Чтобы не пересобирать список сегментов на каждый из resolution^3 семплов,
// сначала вызывают buildField(built) (один раз на перестройку), затем sampleField.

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

// Вклад одной капсулы (сегмента a→b с интерполяцией радиуса) в точке.
function capsuleContribution(x, y, z, seg) {
    const t = closestT(x, y, z, seg.ax, seg.ay, seg.az, seg.bx, seg.by, seg.bz);
    const cx = seg.ax + t * (seg.bx - seg.ax);
    const cy = seg.ay + t * (seg.by - seg.ay);
    const cz = seg.az + t * (seg.bz - seg.az);
    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;
    const d2 = dx * dx + dy * dy + dz * dz;
    const r = seg.ar + t * (seg.br - seg.ar);
    return (r * r) / (d2 + EPS);
}

// Превращает цепочку суставов [{x,y,z,radius}] в массив сегментов-капсул.
function chainToSegments(joints, out) {
    for (let i = 0; i < joints.length - 1; i++) {
        const a = joints[i];
        const b = joints[i + 1];
        out.push({ ax: a.x, ay: a.y, az: a.z, ar: a.radius, bx: b.x, by: b.y, bz: b.z, br: b.radius });
    }
    return out;
}

// Собирает поле из геометрии существа: аддитивные сегменты (тело + конечности)
// и вычитающие (рот). Возвращает { positive, negative, bounds }.
export function buildField(built, k = 2.0) {
    const positive = [];
    chainToSegments(built.spine, positive);
    for (const limb of built.limbs) chainToSegments(limb.joints, positive);

    const negative = [];
    if (built.mouth) {
        const m = built.mouth;
        negative.push({ ax: m.a.x, ay: m.a.y, az: m.a.z, ar: m.a.radius, bx: m.b.x, by: m.b.y, bz: m.b.z, br: m.b.radius });
    }

    return { positive, negative, bounds: fieldBounds(built, k) };
}

// Значение поля в точке: сумма аддитивных метаболов минус вычитающие.
export function sampleField(field, x, y, z) {
    let sum = 0;
    const pos = field.positive;
    for (let i = 0; i < pos.length; i++) sum += capsuleContribution(x, y, z, pos[i]);
    const neg = field.negative;
    for (let i = 0; i < neg.length; i++) sum -= capsuleContribution(x, y, z, neg[i]);
    return sum;
}

// Все «положительные» суставы (тело + конечности) — для расчёта бокса и т.п.
function positiveJoints(built) {
    const pts = [...built.spine];
    for (const limb of built.limbs) pts.push(...limb.joints);
    return pts;
}

// Ограничивающий бокс поля: суставы ± radius * k, чтобы вокруг поверхности был
// «воздух» (иначе marching cubes не замкнёт меш). Рот (вычитающий) и глаза
// (отдельный меш) на бокс не влияют.
export function fieldBounds(built, k = 2.0) {
    const pts = positiveJoints(built);
    if (pts.length === 0) {
        return { min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 1, z: 1 } };
    }
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const p of pts) {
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
