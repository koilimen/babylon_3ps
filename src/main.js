// Точка входа: находит канвас, поднимает игру, аккуратно сообщает об ошибке init.

import { createGame } from './game.js';
import { assertCanvas } from './dom-guards.js';

function showFatalError(message) {
    const banner = document.createElement('div');
    banner.style.cssText =
        'position:absolute;top:0;left:0;right:0;padding:16px;background:#b00020;color:#fff;' +
        'font-family:Arial, sans-serif;font-size:14px;z-index:10';
    banner.textContent = message;
    document.body.appendChild(banner);
}

try {
    const canvas = assertCanvas(document.getElementById('renderCanvas'));
    const game = createGame(canvas);
    game.start();
} catch (err) {
    console.error(err);
    showFatalError(`Не удалось запустить игру: ${err.message}`);
}
