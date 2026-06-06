// Декларативное описание содержимого сцены. Уровень = данные: один массив
// описаний объектов разбирается единым спавнером в game.js, а computeAABB
// (чистая функция) строит из описания коллизионную коробку.
//
// Соглашение: (x, y, z) — основание объекта на земле; y обычно 0. Высота/радиус
// задают размеры. Цвет — [r, g, b] в диапазоне 0..1.

// Твёрдые объекты (участвуют в коллизиях).
export const SCENE_OBJECTS = [
    // Кубы-препятствия: width/height/depth.
    { type: 'box', name: 'box1', x: 5, y: 0, z: 5, width: 2, height: 2, depth: 2, color: [0.6, 0.4, 0.2] },
    { type: 'box', name: 'box2', x: -8, y: 0, z: 3, width: 3, height: 3, depth: 3, color: [0.4, 0.5, 0.7] },
    { type: 'box', name: 'box3', x: 3, y: 0, z: -8, width: 2, height: 1.5, depth: 2, color: [0.7, 0.3, 0.4] },
    { type: 'box', name: 'box4', x: -5, y: 0, z: -5, width: 4, height: 2, depth: 1, color: [0.5, 0.6, 0.3] },
    { type: 'box', name: 'box5', x: 7, y: 0, z: -3, width: 2, height: 4, depth: 2, color: [0.8, 0.5, 0.1] },
    { type: 'box', name: 'box6', x: -10, y: 0, z: -8, width: 2, height: 2, depth: 2, color: [0.3, 0.7, 0.6] },
    { type: 'box', name: 'box7', x: -12, y: 0, z: 6, width: 3, height: 1.5, depth: 3, color: [0.6, 0.2, 0.8] },
    { type: 'box', name: 'box8', x: 10, y: 0, z: 8, width: 2, height: 3, depth: 2, color: [0.9, 0.3, 0.5] },
    { type: 'box', name: 'box9', x: 0, y: 0, z: 12, width: 3, height: 2, depth: 3, color: [0.4, 0.4, 0.8] },
    { type: 'box', name: 'box10', x: 12, y: 0, z: -5, width: 2, height: 2, depth: 2, color: [0.7, 0.6, 0.2] },

    // Цилиндры: radius/height.
    { type: 'cylinder', name: 'cyl1', x: 8, y: 0, z: 0, radius: 1, height: 4, color: [0.5, 0.3, 0.9] },
    { type: 'cylinder', name: 'cyl2', x: -6, y: 0, z: -10, radius: 1.5, height: 3, color: [0.3, 0.8, 0.4] },
    { type: 'cylinder', name: 'cyl3', x: -15, y: 0, z: 0, radius: 1, height: 5, color: [0.9, 0.7, 0.3] },

    // Конусы (полиэдр type 1): radius/height.
    { type: 'cone', name: 'cone1', x: 15, y: 0, z: 5, radius: 1, height: 3, color: [0.8, 0.2, 0.3] },
    { type: 'cone', name: 'cone2', x: -18, y: 0, z: -3, radius: 1.5, height: 4, color: [0.2, 0.6, 0.9] },

    // Сферы: radius.
    { type: 'sphere', name: 'sphere1', x: 5, y: 0, z: 15, radius: 1.5, color: [0.9, 0.4, 0.8] },
    { type: 'sphere', name: 'sphere2', x: -20, y: 0, z: 8, radius: 2, color: [0.4, 0.7, 0.5] },
    { type: 'sphere', name: 'sphere3', x: -22, y: 0, z: -12, radius: 1, color: [0.7, 0.2, 0.6] },

    // Пирамиды (полиэдр): size.
    { type: 'polyhedron', name: 'poly1', x: 20, y: 0, z: -8, size: 2.5, color: [0.3, 0.5, 0.8] },
    { type: 'polyhedron', name: 'poly2', x: 18, y: 0, z: 12, size: 2, color: [0.9, 0.5, 0.2] },

    // Торы: diameter/thickness.
    { type: 'torus', name: 'torus1', x: -5, y: 0, z: 18, diameter: 2, thickness: 0.5, color: [0.8, 0.3, 0.2] },
    { type: 'torus', name: 'torus2', x: 10, y: 0, z: -15, diameter: 1.5, thickness: 0.4, color: [0.2, 0.8, 0.7] },
];

// Декоративные светящиеся сферы (без коллизий).
export const GLOWING_OBJECTS = [
    { name: 'glow1', x: 0, y: 5, z: 0, radius: 1, color: [1, 0.8, 0.2] },
    { name: 'glow2', x: -10, y: 6, z: 10, radius: 0.8, color: [0.2, 0.8, 1] },
    { name: 'glow3', x: 15, y: 7, z: -5, radius: 0.6, color: [1, 0.2, 0.8] },
];

// Строит AABB (коллизионную коробку) из описания объекта. Половинные размеры
// подобраны так, чтобы ПОКРЫВАТЬ меш по горизонтали (использует полный радиус,
// а не вписанный квадрат), иначе игрок проваливался бы сквозь край фигуры.
export function computeAABB(o) {
    let halfX;
    let halfZ;
    let top;
    switch (o.type) {
        case 'box':
            halfX = o.width / 2;
            halfZ = o.depth / 2;
            top = o.height;
            break;
        case 'cylinder':
        case 'cone':
            halfX = o.radius;
            halfZ = o.radius;
            top = o.height;
            break;
        case 'sphere':
            halfX = o.radius;
            halfZ = o.radius;
            top = o.radius * 2;
            break;
        case 'polyhedron':
            halfX = o.size;
            halfZ = o.size;
            top = o.size;
            break;
        case 'torus':
            halfX = o.diameter / 2 + o.thickness;
            halfZ = o.diameter / 2 + o.thickness;
            top = o.thickness * 2;
            break;
        default:
            throw new Error(`Unknown scene object type: ${o.type}`);
    }
    return {
        name: o.name,
        min: { x: o.x - halfX, y: o.y, z: o.z - halfZ },
        max: { x: o.x + halfX, y: o.y + top, z: o.z + halfZ },
    };
}
