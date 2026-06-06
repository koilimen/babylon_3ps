// Точка входа конструктора: модель + сцена Babylon + UI.

import { createCreature } from './creature-model.js';
import { createCreatureApp } from './creator-app.js';
import { createUI } from './creator-ui.js';

function showFatalError(message) {
    const banner = document.createElement('div');
    banner.style.cssText =
        'position:absolute;top:0;left:0;right:0;padding:16px;background:#b00020;color:#fff;' +
        'font-family:Arial, sans-serif;font-size:14px;z-index:10';
    banner.textContent = message;
    document.body.appendChild(banner);
}

try {
    const canvas = document.getElementById('creatorCanvas');
    if (!canvas) throw new Error('Не найден <canvas id="creatorCanvas">');
    const uiRoot = document.getElementById('ui');
    if (!uiRoot) throw new Error('Не найден контейнер #ui');

    const model = createCreature();
    const app = createCreatureApp(canvas, model);
    createUI(uiRoot, model, app);
    app.start();
} catch (err) {
    console.error(err);
    showFatalError(`Не удалось запустить конструктор: ${err.message}`);
}
