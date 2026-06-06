// Проверки DOM-окружения, не зависящие от Babylon (тестируются в node).

// Проверяет, что элемент канваса существует, иначе бросает понятную ошибку.
export function assertCanvas(canvas) {
    if (!canvas) {
        throw new Error('Render canvas not found: ожидается элемент <canvas id="renderCanvas">');
    }
    return canvas;
}
