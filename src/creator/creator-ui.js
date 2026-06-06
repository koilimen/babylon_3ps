// Минимальный UI конструктора (DOM). Меняет модель/настройки и просит приложение
// перестроить форму (debounce) либо обновляет параметры анимации «вживую».

import { addJoint, removeJoint, setRadius } from './creature-model.js';

function slider(label, min, max, step, value, onInput) {
    const wrap = document.createElement('label');
    wrap.className = 'ctl';
    const span = document.createElement('span');
    span.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    const val = document.createElement('em');
    val.textContent = Number(value).toFixed(2);
    input.addEventListener('input', () => {
        val.textContent = Number(input.value).toFixed(2);
        onInput(Number(input.value));
    });
    wrap.append(span, input, val);
    return wrap;
}

function button(text, className) {
    const b = document.createElement('button');
    b.textContent = text;
    if (className) b.className = className;
    return b;
}

export function createUI(container, model, app) {
    function render() {
        container.innerHTML = '';

        const title = document.createElement('h2');
        title.textContent = 'Конструктор существа';
        container.append(title);

        const hint = document.createElement('p');
        hint.className = 'hint';
        hint.textContent = 'ЛКМ-перетаскивание — вращение камеры, колесо — зум.';
        container.append(hint);

        const jointsHead = document.createElement('h3');
        jointsHead.textContent = 'Суставы (позвоночник)';
        container.append(jointsHead);

        model.joints.forEach((j, i) => {
            const row = document.createElement('div');
            row.className = 'joint';
            row.append(slider(`#${i + 1} радиус`, 0.1, 1.5, 0.05, j.radius, (v) => {
                setRadius(model, i, v);
                app.requestRebuild();
            }));
            const remove = button('✕', 'rm');
            remove.title = 'Удалить сустав';
            remove.disabled = model.joints.length <= 2;
            remove.addEventListener('click', () => {
                removeJoint(model, i);
                app.requestRebuild();
                render();
            });
            row.append(remove);
            container.append(row);
        });

        const add = button('+ Добавить сустав', 'wide');
        add.addEventListener('click', () => {
            addJoint(model);
            app.requestRebuild();
            render();
        });
        container.append(add);

        const surfHead = document.createElement('h3');
        surfHead.textContent = 'Поверхность (marching cubes)';
        container.append(surfHead);
        container.append(slider('Разрешение', 16, 64, 1, app.settings.resolution, (v) => {
            app.settings.resolution = Math.round(v);
            app.requestRebuild();
        }));
        container.append(slider('Изозначение', 0.5, 2.0, 0.05, app.settings.isolevel, (v) => {
            app.settings.isolevel = v;
            app.requestRebuild();
        }));

        const animHead = document.createElement('h3');
        animHead.textContent = 'Анимация';
        container.append(animHead);
        container.append(slider('Амплитуда', 0, 0.8, 0.02, app.settings.amplitude, (v) => {
            app.settings.amplitude = v;
        }));
        container.append(slider('Скорость', 0, 6, 0.1, app.settings.speed, (v) => {
            app.settings.speed = v;
        }));

        const play = button('', 'wide');
        const setLabel = () => { play.textContent = app.settings.playing ? '⏸ Пауза' : '▶ Играть'; };
        setLabel();
        play.addEventListener('click', () => {
            app.settings.playing = !app.settings.playing;
            setLabel();
        });
        container.append(play);
    }

    render();
    return { render };
}
