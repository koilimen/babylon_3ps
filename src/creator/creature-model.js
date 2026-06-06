// Параметрическая модель существа. Источник истины — НЕ геометрия, а параметры:
// радиусы позвоночника + группы (ноги/руки/голова/глаза/рот). Геометрию из них
// строит creature-build.js. Чистый модуль (без Babylon).
//
// Шаблоны (пресеты) задают стартовый набор параметров: четвероногое (по умолчанию),
// двуногое, блоб. Позвоночник редактируется как массив радиусов (позиции считает
// билдер), что сохраняет старый UX «лепки силуэта» радиусами + добавить/удалить.

export const MIN_RADIUS = 0.05;
export const TEMPLATES = ['quadruped', 'biped', 'blob'];

// Параметры по шаблону. Возвращает свежий объект (без общих ссылок между моделями).
export function templateParams(template) {
    switch (template) {
        case 'biped':
            return {
                template: 'biped',
                spine: [0.42, 0.54, 0.46],
                body: { length: 2.2, arch: 0.0 },
                legs: { pairs: 1, length: 1.5, thickness: 0.26, spread: 0.32, splay: 0.08 },
                arms: { enabled: true, pairs: 1, length: 1.3, thickness: 0.2 },
                head: { size: 0.55, length: 0.55, lift: 0.0 },
                eyes: { size: 0.15, spacing: 0.26, height: 0.16, forward: 0.42 },
                mouth: { enabled: true, width: 0.38, height: 0.24, forward: 0.46, depth: 0.3 },
            };
        case 'blob':
            return {
                template: 'blob',
                spine: [0.85, 1.0, 0.8],
                body: { length: 2.0, arch: 0.0 },
                legs: { pairs: 0, length: 0.9, thickness: 0.28, spread: 0.3, splay: 0.1 },
                arms: { enabled: false, pairs: 1, length: 1.0, thickness: 0.22 },
                head: { size: 0.55, length: 0.7, lift: 0.15 },
                eyes: { size: 0.18, spacing: 0.3, height: 0.3, forward: 0.4 },
                mouth: { enabled: true, width: 0.5, height: 0.2, forward: 0.5, depth: 0.36 },
            };
        case 'quadruped':
        default:
            // Тоньше тела + длиннее ног, чтобы корпус заметно парил над землёй и
            // ноги читались как ноги (а не тонули в «картошке»-блобе).
            return {
                template: 'quadruped',
                spine: [0.32, 0.46, 0.52, 0.48, 0.38],
                body: { length: 3.2, arch: 0.14 },
                legs: { pairs: 2, length: 1.7, thickness: 0.24, spread: 0.32, splay: 0.12 },
                arms: { enabled: false, pairs: 2, length: 1.0, thickness: 0.2 },
                head: { size: 0.5, length: 0.7, lift: 0.18 },
                eyes: { size: 0.14, spacing: 0.27, height: 0.2, forward: 0.36 },
                mouth: { enabled: true, width: 0.4, height: 0.18, forward: 0.46, depth: 0.3 },
            };
    }
}

// Создаёт модель по шаблону (по умолчанию — четвероногое).
export function createCreature(template = 'quadruped') {
    return templateParams(template);
}

// Переключает модель на другой шаблон (мутирует на месте, чтобы UI/приложение
// сохранили ссылку на ту же модель).
export function applyTemplate(model, template) {
    const next = templateParams(template);
    for (const key of Object.keys(model)) delete model[key];
    Object.assign(model, next);
    return model;
}

// --- Позвоночник: массив радиусов ---

export function setSpineRadius(model, index, radius) {
    if (index >= 0 && index < model.spine.length) {
        model.spine[index] = Math.max(MIN_RADIUS, radius);
    }
    return model;
}

// Добавляет позвонок в конец (радиус — чуть меньше последнего).
export function addSpineJoint(model) {
    const last = model.spine[model.spine.length - 1] ?? 0.5;
    model.spine.push(Math.max(MIN_RADIUS, last * 0.85));
    return model;
}

// Удаляет позвонок (минимум два — иначе нет «кости»-отрезка тела).
export function removeSpineJoint(model, index) {
    if (model.spine.length <= 2) return model;
    if (index >= 0 && index < model.spine.length) {
        model.spine.splice(index, 1);
    }
    return model;
}

// Универсальный сеттер параметра группы (UI передаёт уже валидные значения слайдеров;
// нижние границы радиусов гарантирует билдер). Возвращает модель.
export function setParam(model, group, key, value) {
    if (model[group] && key in model[group]) {
        model[group][key] = value;
    }
    return model;
}
