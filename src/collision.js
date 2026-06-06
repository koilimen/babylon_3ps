// Чистая логика коллизий по AABB. Игрок и препятствия — выровненные по осям коробки.
// Игрок: центр `pos` ({x, y, z}, y — центр капсулы) и полуразмеры `half` ({x, y, z}).
// Препятствие `box`: { min: {x,y,z}, max: {x,y,z} }.
// Модуль не импортирует Babylon и полностью тестируем.

import { applyGravity } from './physics.js';

// Пересекаются ли AABB игрока и объекта по всем трём осям.
export function overlaps3D(pos, half, box) {
    return (
        pos.x + half.x > box.min.x && pos.x - half.x < box.max.x &&
        pos.y + half.y > box.min.y && pos.y - half.y < box.max.y &&
        pos.z + half.z > box.min.z && pos.z - half.z < box.max.z
    );
}

// Горизонтальное блокирование: выталкивает игрока из объектов по оси наименьшего
// проникновения (X или Z). Низкие объекты (верх не выше ступней более чем на
// stepHeight) пропускаются — на них можно зайти/заскочить. Мутирует pos.
export function resolveHorizontal(pos, half, boxes, collision) {
    for (const box of boxes) {
        if (!overlaps3D(pos, half, box)) continue;

        const playerBottom = pos.y - half.y;
        // На низкие объекты не блокируем — игрок заходит на них как на ступеньку.
        if (box.max.y - playerBottom <= collision.stepHeight) continue;

        const penToMinX = (pos.x + half.x) - box.min.x; // выталкивание в -X
        const penToMaxX = box.max.x - (pos.x - half.x); // выталкивание в +X
        const penX = Math.min(penToMinX, penToMaxX);

        const penToMinZ = (pos.z + half.z) - box.min.z; // выталкивание в -Z
        const penToMaxZ = box.max.z - (pos.z - half.z); // выталкивание в +Z
        const penZ = Math.min(penToMinZ, penToMaxZ);

        if (penX < penZ) {
            pos.x += penToMinX < penToMaxX ? -penX : penX;
        } else {
            pos.z += penToMinZ < penToMaxZ ? -penZ : penZ;
        }
    }
}

// Вертикальное разрешение: приземление на верх объекта (при падении) или удар
// головой о низ (при подъёме). Мутирует pos.y. Возвращает { velocityY, onGround }.
export function resolveVertical(pos, half, velocityY, boxes, collision) {
    let onGround = false;
    for (const box of boxes) {
        // Горизонтальное перекрытие с учётом радиуса игрока.
        if (pos.x + half.x <= box.min.x || pos.x - half.x >= box.max.x) continue;
        if (pos.z + half.z <= box.min.z || pos.z - half.z >= box.max.z) continue;

        const playerBottom = pos.y - half.y;
        const playerTop = pos.y + half.y;

        if (velocityY <= 0 &&
            playerBottom <= box.max.y &&
            playerBottom >= box.min.y - collision.snapTolerance) {
            // Падает и касается верха — ставим на поверхность.
            pos.y = box.max.y + half.y;
            velocityY = 0;
            onGround = true;
        } else if (velocityY > 0 &&
            playerTop >= box.min.y &&
            playerTop <= box.max.y + collision.snapTolerance) {
            // Поднимается и бьётся головой о низ — гасим скорость.
            pos.y = box.min.y - half.y;
            velocityY = 0;
        }
    }
    return { velocityY, onGround };
}

// Столкновение с землёй, если игрок не приземлился на объект. Мутирует pos.y.
export function resolveGround(pos, velocityY, groundY, onGround) {
    if (!onGround && pos.y <= groundY) {
        pos.y = groundY;
        return { velocityY: 0, onGround: true };
    }
    return { velocityY, onGround };
}

// Полный шаг физики игрока за время dt: горизонталь -> блок -> гравитация ->
// вертикаль -> земля. Мутирует pos (включая pos.y). Возвращает { velocityY, onGround }.
export function stepPlayer(pos, velocityY, half, moveDelta, boxes, config, dt) {
    // 1. Горизонтальное перемещение и его разрешение.
    pos.x += moveDelta.x;
    pos.z += moveDelta.z;
    resolveHorizontal(pos, half, boxes, config.collision);

    // 2. Гравитация и вертикальное перемещение.
    velocityY = applyGravity(velocityY, config.physics.gravity, dt);
    pos.y += velocityY * dt;

    // 3. Вертикальное разрешение и земля.
    const vertical = resolveVertical(pos, half, velocityY, boxes, config.collision);
    const ground = resolveGround(pos, vertical.velocityY, config.world.groundY, vertical.onGround);
    return { velocityY: ground.velocityY, onGround: ground.onGround };
}
