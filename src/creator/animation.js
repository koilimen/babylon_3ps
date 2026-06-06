// Процедурная анимация скелета: бегущая синус-волна по позвоночнику (slither).
// Чистый модуль — возвращает локальные углы поворота (рад) на кость. Babylon
// применяет их к костям, GPU-скиннинг деформирует меш.

// time — секунды; boneCount — число костей; параметры волны.
// Возвращает массив углов длиной boneCount, ограниченных amplitude.
export function poseAt(time, boneCount, { amplitude = 0.3, speed = 3, phasePerBone = 0.8 } = {}) {
    const angles = new Array(boneCount);
    for (let i = 0; i < boneCount; i++) {
        angles[i] = amplitude * Math.sin(speed * time - i * phasePerBone);
    }
    return angles;
}
