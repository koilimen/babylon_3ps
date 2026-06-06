// Привязка ввода (клавиатура, мышь, захват курсора). Этот модуль трогает DOM/камеру
// и проверяется интеграционными тестами в jsdom. Чистая математика (кламп угла)
// вынесена в math-utils, чтобы тестироваться отдельно.

import { clamp } from './math-utils.js';

const KEY_MAP = {
    KeyW: 'forward',
    ArrowUp: 'forward',
    KeyS: 'backward',
    ArrowDown: 'backward',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
};

const ARROW_CODES = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

// Состояние нажатых клавиш направления.
export function createInputState() {
    return { forward: false, backward: false, left: false, right: false };
}

// Навешивает обработчики и возвращает функцию-деструктор для снятия слушателей.
// Зависимости (window/document) передаются явно — это упрощает тестирование.
export function setupInput({ window, document, canvas, input, camera, config, onJump }) {
    const resetKeys = () => {
        input.forward = false;
        input.backward = false;
        input.left = false;
        input.right = false;
    };

    const onKeyDown = (e) => {
        // Стрелки иначе прокручивают страницу.
        if (ARROW_CODES.has(e.code)) e.preventDefault();
        const action = KEY_MAP[e.code];
        if (action) {
            input[action] = true;
        } else if (e.code === 'Space') {
            onJump();
        }
    };

    const onKeyUp = (e) => {
        const action = KEY_MAP[e.code];
        if (action) input[action] = false;
    };

    // Сбрасываем клавиши при потере фокуса/сворачивании — иначе игрок «уедет»
    // с зажатой клавишей, пока окно неактивно.
    const onVisibilityChange = () => {
        if (document.hidden) resetKeys();
    };

    // Вращение камеры — единственный источник (attachControl не используется),
    // работает только при активном захвате курсора, угол beta ограничен.
    const onMouseMove = (e) => {
        if (document.pointerLockElement !== canvas) return;
        camera.alpha -= e.movementX * config.camera.sensitivity;
        camera.beta = clamp(
            camera.beta - e.movementY * config.camera.sensitivity,
            config.camera.lowerBetaLimit,
            config.camera.upperBetaLimit,
        );
    };

    const onClick = () => {
        if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
            canvas.requestPointerLock();
        }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', resetKeys);
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('mousemove', onMouseMove);

    return function dispose() {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', resetKeys);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        canvas.removeEventListener('click', onClick);
        canvas.removeEventListener('mousemove', onMouseMove);
    };
}
