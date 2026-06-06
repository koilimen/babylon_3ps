// Строит геометрию существа из параметров модели (creature-model.js). Чистый
// модуль: на вход — параметры, на выход — конкретные точки (суставы) тела,
// конечностей, глаз и рта. Всё, что дальше (поле, кости, скиннинг), потребляет
// именно этот результат, а не «сырые» параметры.
//
// Система координат: земля — плоскость y = 0; существо «стоит» стопами на ней.
// Перед существа — +Z, право — +X. Билатеральная симметрия по плоскости X = 0.

import { MIN_RADIUS } from './creature-model.js';

const clampR = (r) => Math.max(MIN_RADIUS, r);

// Линейно интерполированный радиус тела вдоль позвоночника в координате z
// (для расчёта точки крепления бедра к боку тела).
function bodyRadiusAtZ(spine, z) {
    if (spine.length === 1) return spine[0].radius;
    for (let i = 0; i < spine.length - 1; i++) {
        const a = spine[i];
        const b = spine[i + 1];
        const lo = Math.min(a.z, b.z);
        const hi = Math.max(a.z, b.z);
        if (z >= lo && z <= hi && hi > lo) {
            const t = (z - a.z) / (b.z - a.z);
            return a.radius + t * (b.radius - a.radius);
        }
    }
    // За пределами — ближайший конец.
    return Math.abs(z - spine[0].z) < Math.abs(z - spine[spine.length - 1].z)
        ? spine[0].radius
        : spine[spine.length - 1].radius;
}

// Индекс ближайшего по z позвонка (для привязки кости конечности к спине).
function nearestSpineIndex(spine, z) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < spine.length; i++) {
        const d = Math.abs(spine[i].z - z);
        if (d < bestD) { bestD = d; best = i; }
    }
    return best;
}

// Позвоночник + голова как цепочка суставов {x,y,z,radius,kind}. Голова — всегда
// последний сустав цепочки (kind:'head'), чтобы глаза крепились к её кости.
function buildSpine(model) {
    const n = model.spine.length;
    const joints = [];

    if (model.template === 'biped') {
        // Вертикальный позвоночник: бёдра внизу (y = длина ног), плечи вверху.
        const hipY = model.legs.length;
        const topY = hipY + model.body.length;
        for (let i = 0; i < n; i++) {
            const t = n > 1 ? i / (n - 1) : 0;
            joints.push({ x: 0, y: hipY + (topY - hipY) * t, z: 0, radius: clampR(model.spine[i]), kind: 'spine' });
        }
        joints.push({ x: 0, y: topY + model.head.length, z: model.head.lift, radius: clampR(model.head.size), kind: 'head' });
        return joints;
    }

    // quadruped / blob: горизонтальный позвоночник вдоль Z на высоте стойки.
    const standHeight = model.template === 'blob'
        ? Math.max(...model.spine) // блоб лежит на земле
        : model.legs.length;       // тело на высоте ног, стопы достанут до y = 0
    const half = model.body.length / 2;
    for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) : 0.5;
        joints.push({
            x: 0,
            y: standHeight + model.body.arch * Math.sin(Math.PI * t),
            z: -half + model.body.length * t,
            radius: clampR(model.spine[i]),
            kind: 'spine',
        });
    }
    // Голова за передним концом (+Z), чуть приподнята.
    joints.push({
        x: 0,
        y: standHeight + model.head.lift,
        z: half + model.head.length,
        radius: clampR(model.head.size),
        kind: 'head',
    });
    return joints;
}

// Одна нога: цепочка бедро→колено→стопа, стопа на земле (y = 0). Колено
// отведено наружу для лёгкого изгиба (не «палка»).
function buildLeg(model, spine, attachZ, side, pairIndex, hipY) {
    const t = model.legs.thickness;
    const r = bodyRadiusAtZ(spine, attachZ);
    const hipX = side * r * 0.6;
    const footX = side * (r * 0.6 + model.legs.spread);
    const kneeX = side * (r * 0.6 + model.legs.spread * 0.4 + model.legs.splay);
    return {
        kind: 'leg',
        side: side > 0 ? 'R' : 'L',
        pairIndex,
        attachIndex: nearestSpineIndex(spine, attachZ),
        joints: [
            { x: hipX, y: hipY, z: attachZ, radius: clampR(t) },
            { x: kneeX, y: hipY * 0.5, z: attachZ, radius: clampR(t * 0.85) },
            { x: footX, y: 0, z: attachZ, radius: clampR(t * 0.7) },
        ],
    };
}

// Одна рука: плечо→локоть→кисть, свисает вниз-вперёд от верха тела.
function buildArm(model, spine, side, pairIndex) {
    const t = model.arms.thickness;
    const shoulder = spine[spine.length - 2] || spine[spine.length - 1];
    const r = shoulder.radius;
    const sx = side * r * 0.75;
    const sy = shoulder.y;
    const L = model.arms.length;
    return {
        kind: 'arm',
        side: side > 0 ? 'R' : 'L',
        pairIndex,
        attachIndex: spine.indexOf(shoulder),
        joints: [
            { x: sx, y: sy, z: shoulder.z, radius: clampR(t) },
            { x: sx + side * (r * 0.7 + 0.1), y: sy - L * 0.5, z: shoulder.z + 0.1, radius: clampR(t * 0.85) },
            { x: sx + side * (r * 1.0 + 0.15), y: sy - L, z: shoulder.z + 0.2, radius: clampR(t * 0.7) },
        ],
    };
}

// Симметричные пары конечностей (ноги + опционально руки).
function buildLimbs(model, spine) {
    const limbs = [];
    const half = model.body.length / 2;
    const hipY = model.template === 'biped' ? model.legs.length : model.legs.length;

    for (let p = 0; p < model.legs.pairs; p++) {
        let attachZ;
        if (model.template === 'biped') {
            attachZ = spine[0].z; // у двуногого ноги у бёдер (низ позвоночника)
        } else {
            const tz = model.legs.pairs === 1 ? 0.5 : p / (model.legs.pairs - 1);
            attachZ = -half + model.body.length * (0.18 + 0.64 * tz);
        }
        limbs.push(buildLeg(model, spine, attachZ, -1, p, hipY));
        limbs.push(buildLeg(model, spine, attachZ, +1, p, hipY));
    }

    if (model.arms.enabled) {
        limbs.push(buildArm(model, spine, -1, 0));
        limbs.push(buildArm(model, spine, +1, 0));
    }

    return limbs;
}

// Глаза — симметричная пара отдельных сфер на голове (рендерятся отдельным мешем,
// в поле НЕ входят). Привязаны к кости головы.
function buildEyes(model, spine) {
    const head = spine[spine.length - 1];
    const headBoneIndex = spine.length - 1;
    return [-1, 1].map((side) => ({
        x: side * model.eyes.spacing,
        y: head.y + model.eyes.height,
        z: head.z + model.eyes.forward,
        radius: clampR(model.eyes.size),
        headBoneIndex,
    }));
}

// Рот — вычитающая капсула поперёк лица (карман в поле = впадина рта). null если выключен.
function buildMouth(model, spine) {
    if (!model.mouth || !model.mouth.enabled) return null;
    const head = spine[spine.length - 1];
    const y = head.y - model.mouth.height;
    const z = head.z + model.mouth.forward;
    const hw = model.mouth.width / 2;
    return {
        a: { x: -hw, y, z, radius: clampR(model.mouth.depth) },
        b: { x: hw, y, z, radius: clampR(model.mouth.depth) },
    };
}

// Полная геометрия существа.
export function buildCreature(model) {
    const spine = buildSpine(model);
    return {
        template: model.template,
        spine,                         // цепочка {x,y,z,radius,kind} (последний — голова)
        limbs: buildLimbs(model, spine),
        eyes: buildEyes(model, spine),
        mouth: buildMouth(model, spine),
        standHeight: spine[0].y,
    };
}
