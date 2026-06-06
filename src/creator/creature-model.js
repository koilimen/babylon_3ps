// Редактируемая модель существа: упорядоченная цепочка суставов (позвоночник).
// Каждый сустав = {x, y, z, radius}. Кости — отрезки между соседними суставами;
// для скелета один «костяной» узел на сустав (цепочка). Чистый модуль.

const MIN_RADIUS = 0.05;

// Стартовое существо: пять суставов вдоль оси Z, толще в середине (тело),
// тоньше к голове и хвосту.
export function createCreature() {
    return {
        joints: [
            { x: 0, y: 0, z: -2.0, radius: 0.5 },
            { x: 0, y: 0, z: -1.0, radius: 0.85 },
            { x: 0, y: 0, z: 0.0, radius: 1.0 },
            { x: 0, y: 0, z: 1.0, radius: 0.8 },
            { x: 0, y: 0, z: 1.8, radius: 0.6 },
        ],
    };
}

// Добавляет сустав, продолжая цепочку за последним суставом по тому же шагу.
export function addJoint(model, joint) {
    if (joint) {
        model.joints.push({ x: joint.x, y: joint.y, z: joint.z, radius: Math.max(MIN_RADIUS, joint.radius ?? 0.5) });
        return model;
    }
    const n = model.joints.length;
    const last = model.joints[n - 1];
    const prev = model.joints[n - 2] || { x: last.x, y: last.y, z: last.z - 1 };
    model.joints.push({
        x: last.x + (last.x - prev.x),
        y: last.y + (last.y - prev.y),
        z: last.z + (last.z - prev.z),
        radius: Math.max(MIN_RADIUS, last.radius * 0.8),
    });
    return model;
}

// Удаляет сустав по индексу (не даёт опуститься ниже двух суставов).
export function removeJoint(model, index) {
    if (model.joints.length <= 2) return model;
    if (index >= 0 && index < model.joints.length) {
        model.joints.splice(index, 1);
    }
    return model;
}

// Перемещает сустав.
export function moveJoint(model, index, pos) {
    const j = model.joints[index];
    if (!j) return model;
    if (pos.x !== undefined) j.x = pos.x;
    if (pos.y !== undefined) j.y = pos.y;
    if (pos.z !== undefined) j.z = pos.z;
    return model;
}

// Меняет радиус сустава (с нижней границей).
export function setRadius(model, index, radius) {
    const j = model.joints[index];
    if (j) j.radius = Math.max(MIN_RADIUS, radius);
    return model;
}

// Позиции суставов как точки {x, y, z} — для скиннинга и построения скелета.
export function jointPositions(model) {
    return model.joints.map((j) => ({ x: j.x, y: j.y, z: j.z }));
}
