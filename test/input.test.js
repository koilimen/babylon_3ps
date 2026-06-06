// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createInputState, setupInput } from '../src/input.js';
import { CONFIG } from '../src/config.js';

function dispatchKey(target, type, code) {
    const e = new KeyboardEvent(type, { code, cancelable: true });
    target.dispatchEvent(e);
    return e;
}

function mouseMove(movementX, movementY) {
    const e = new MouseEvent('mousemove');
    Object.defineProperty(e, 'movementX', { value: movementX });
    Object.defineProperty(e, 'movementY', { value: movementY });
    return e;
}

describe('setupInput', () => {
    let input;
    let camera;
    let canvas;
    let onJump;
    let dispose;

    beforeEach(() => {
        input = createInputState();
        camera = { alpha: 0, beta: 1 };
        canvas = document.createElement('canvas');
        canvas.requestPointerLock = vi.fn();
        document.body.appendChild(canvas);
        onJump = vi.fn();
        Object.defineProperty(document, 'pointerLockElement', { value: null, configurable: true });
        Object.defineProperty(document, 'hidden', { value: false, configurable: true });
        dispose = setupInput({ window, document, canvas, input, camera, config: CONFIG, onJump });
    });

    afterEach(() => {
        dispose();
        canvas.remove();
    });

    it('WASD и стрелки выставляют/снимают состояние', () => {
        dispatchKey(window, 'keydown', 'KeyW');
        expect(input.forward).toBe(true);
        dispatchKey(window, 'keyup', 'KeyW');
        expect(input.forward).toBe(false);
        dispatchKey(window, 'keydown', 'ArrowLeft');
        expect(input.left).toBe(true);
    });

    it('стрелки вызывают preventDefault (страница не скроллится)', () => {
        const e = dispatchKey(window, 'keydown', 'ArrowUp');
        expect(e.defaultPrevented).toBe(true);
    });

    it('обычные клавиши не отменяют действие по умолчанию', () => {
        const e = dispatchKey(window, 'keydown', 'KeyW');
        expect(e.defaultPrevented).toBe(false);
    });

    it('Space вызывает onJump', () => {
        dispatchKey(window, 'keydown', 'Space');
        expect(onJump).toHaveBeenCalledOnce();
    });

    it('blur сбрасывает зажатые клавиши', () => {
        input.forward = true;
        input.right = true;
        window.dispatchEvent(new Event('blur'));
        expect(input.forward).toBe(false);
        expect(input.right).toBe(false);
    });

    it('сворачивание (visibilitychange + hidden) сбрасывает клавиши', () => {
        input.forward = true;
        Object.defineProperty(document, 'hidden', { value: true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        expect(input.forward).toBe(false);
    });

    it('mousemove без захвата курсора не вращает камеру', () => {
        canvas.dispatchEvent(mouseMove(50, 0));
        expect(camera.alpha).toBe(0);
    });

    it('mousemove при захвате вращает камеру и ограничивает beta клампом', () => {
        Object.defineProperty(document, 'pointerLockElement', { value: canvas, configurable: true });
        canvas.dispatchEvent(mouseMove(100, -100000));
        expect(camera.alpha).not.toBe(0);
        expect(camera.beta).toBe(CONFIG.camera.upperBetaLimit);
    });

    it('click без захвата запрашивает pointer lock', () => {
        canvas.dispatchEvent(new MouseEvent('click'));
        expect(canvas.requestPointerLock).toHaveBeenCalled();
    });

    it('после dispose обработчики сняты', () => {
        dispose();
        dispatchKey(window, 'keydown', 'KeyW');
        expect(input.forward).toBe(false);
        dispose = () => {};
    });
});
