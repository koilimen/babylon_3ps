// Процедурная idle-анимация существа: лёгкое «дыхание»/покачивание тела и мягкое
// маятниковое движение ног (вес переносится с лапы на лапу). Чистый модуль —
// возвращает локальные углы поворота на кость; Babylon применяет их, GPU-скиннинг
// деформирует меш. Это заменяет прежнюю «бегущую волну» (она делала тело червём).
//
// Кость в bind-позе ориентирована как родитель (локальная матрица — чистый сдвиг),
// поэтому pitch (вокруг локального X) ноги качает её вперёд-назад, roll — вбок.

// time — секунды; bones — массив описаний костей с {kind, side, pairIndex}.
// Возвращает массив { yaw, pitch, roll } длиной bones.length, по модулю <= amplitude.
export function poseCreature(time, bones, { amplitude = 0.18, speed = 2 } = {}) {
    const out = new Array(bones.length);
    for (let i = 0; i < bones.length; i++) {
        const b = bones[i];
        let yaw = 0, pitch = 0, roll = 0;

        if (b.kind === 'leg') {
            // Противофаза левой/правой и сдвиг по парам — походка-переминание.
            const phase = (b.side === 'R' ? 0 : Math.PI) + (b.pairIndex || 0) * (Math.PI * 0.5);
            pitch = amplitude * Math.sin(speed * time + phase);
        } else if (b.kind === 'arm') {
            const phase = (b.side === 'R' ? Math.PI : 0) + Math.PI * 0.5;
            pitch = amplitude * 0.8 * Math.sin(speed * time + phase);
        } else if (b.kind === 'head') {
            pitch = amplitude * 0.4 * Math.sin(speed * time * 0.7);
        } else {
            // Позвоночник: едва заметное покачивание корпуса.
            roll = amplitude * 0.25 * Math.sin(speed * time * 0.5);
        }

        out[i] = { yaw, pitch, roll };
    }
    return out;
}
