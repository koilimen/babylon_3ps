// Скиннинг сгенерированного меша: каждой вершине назначаются веса костей по
// близости к суставам (одна кость на сустав). Чистый модуль. Формат вывода —
// под Babylon: matricesIndices/Weights по 4 значения на вершину (хватает топ-2).

const EPS = 1e-4;

// positions — плоский массив [x,y,z, ...]; joints — [{x,y,z}] (позиции костей).
// influencers — сколько ближайших костей влияет на вершину (1..4).
export function computeBoneWeights(positions, joints, { influencers = 2 } = {}) {
    const vertexCount = positions.length / 3;
    const k = Math.max(1, Math.min(influencers, 4, joints.length));
    const matricesIndices = new Float32Array(vertexCount * 4);
    const matricesWeights = new Float32Array(vertexCount * 4);

    // Переиспользуемый буфер весов по всем суставам.
    const weights = new Array(joints.length);

    for (let v = 0; v < vertexCount; v++) {
        const px = positions[v * 3];
        const py = positions[v * 3 + 1];
        const pz = positions[v * 3 + 2];

        for (let i = 0; i < joints.length; i++) {
            const dx = px - joints[i].x;
            const dy = py - joints[i].y;
            const dz = pz - joints[i].z;
            const d2 = dx * dx + dy * dy + dz * dz;
            weights[i] = { index: i, w: 1 / (d2 + EPS) };
        }

        // Топ-k по убыванию веса (частичная сортировка выбором — k мало).
        for (let s = 0; s < k; s++) {
            let best = s;
            for (let i = s + 1; i < weights.length; i++) {
                if (weights[i].w > weights[best].w) best = i;
            }
            if (best !== s) {
                const tmp = weights[s];
                weights[s] = weights[best];
                weights[best] = tmp;
            }
        }

        let sum = 0;
        for (let s = 0; s < k; s++) sum += weights[s].w;

        for (let s = 0; s < k; s++) {
            matricesIndices[v * 4 + s] = weights[s].index;
            matricesWeights[v * 4 + s] = sum > 0 ? weights[s].w / sum : (s === 0 ? 1 : 0);
        }
        // Оставшиеся слоты остаются нулевыми (индекс 0, вес 0).
    }

    return { matricesIndices, matricesWeights };
}
