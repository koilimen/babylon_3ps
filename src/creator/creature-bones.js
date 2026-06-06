// Разворачивает геометрию существа в упорядоченное дерево костей — единый
// источник порядка и для скелета Babylon, и для скиннинга (чтобы индексы костей
// и веса совпадали по построению). Чистый модуль.
//
// Гарантии порядка: родитель всегда идёт раньше ребёнка (сначала вся цепочка
// позвоночника, затем конечности — каждая привязана к позвонку с меньшим индексом).
// Формат кости: { name, x, y, z, parentIndex, kind, side, pairIndex }.
// parentIndex = -1 у корня (первый позвонок).

export function flattenBones(built) {
    const bones = [];

    // Позвоночник + голова: цепочка, корень — индекс 0.
    built.spine.forEach((j, i) => {
        bones.push({
            name: `spine${i}`,
            x: j.x, y: j.y, z: j.z,
            parentIndex: i - 1,        // -1 для корня
            kind: j.kind,              // 'spine' | 'head'
            side: 'C',
            pairIndex: -1,
        });
    });

    // Конечности: первая кость крепится к позвонку attachIndex, дальше — цепочкой.
    built.limbs.forEach((limb, li) => {
        limb.joints.forEach((j, ji) => {
            const parentIndex = ji === 0 ? limb.attachIndex : bones.length - 1;
            bones.push({
                name: `${limb.kind}${li}_${ji}`,
                x: j.x, y: j.y, z: j.z,
                parentIndex,
                kind: limb.kind,        // 'leg' | 'arm'
                side: limb.side,        // 'L' | 'R'
                pairIndex: limb.pairIndex,
            });
        });
    });

    return bones;
}

// Позиции костей как [{x,y,z}] — вход для скиннинга (computeBoneWeights).
export function bonePositions(bones) {
    return bones.map((b) => ({ x: b.x, y: b.y, z: b.z }));
}
