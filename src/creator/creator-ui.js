// Параметрический UI конструктора (DOM). Меняет параметры модели/настройки и
// просит приложение перестроить форму (debounce) либо обновляет анимацию вживую.

import {
    applyTemplate,
    setParam,
    setSpineRadius,
    addSpineJoint,
    removeSpineJoint,
    TEMPLATES,
} from './creature-model.js';

const TEMPLATE_LABELS = { quadruped: 'Четвероногое', biped: 'Двуногое', blob: 'Блоб' };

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
    const fmt = (v) => (step >= 1 ? String(Math.round(v)) : Number(v).toFixed(2));
    val.textContent = fmt(value);
    input.addEventListener('input', () => {
        val.textContent = fmt(input.value);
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

function heading(text) {
    const h = document.createElement('h3');
    h.textContent = text;
    return h;
}

export function createUI(container, model, app) {
    // Слайдер параметра группы модели (shape -> перестройка с дебаунсом).
    function paramSlider(group, key, label, min, max, step) {
        return slider(label, min, max, step, model[group][key], (v) => {
            setParam(model, group, key, v);
            app.requestRebuild();
        });
    }

    function render() {
        container.innerHTML = '';

        const title = document.createElement('h2');
        title.textContent = 'Конструктор существа';
        container.append(title);

        const hint = document.createElement('p');
        hint.className = 'hint';
        hint.textContent = 'ЛКМ — вращение камеры, колесо — зум.';
        container.append(hint);

        // --- Пресеты ---
        container.append(heading('Шаблон'));
        const presets = document.createElement('div');
        presets.className = 'row';
        for (const t of TEMPLATES) {
            const b = button(TEMPLATE_LABELS[t] || t);
            if (model.template === t) b.classList.add('active');
            b.addEventListener('click', () => {
                applyTemplate(model, t);
                app.requestRebuild();
                render();
            });
            presets.append(b);
        }
        container.append(presets);

        // --- Позвоночник (радиусы) ---
        container.append(heading('Тело (позвоночник)'));
        model.spine.forEach((r, i) => {
            const row = document.createElement('div');
            row.className = 'joint';
            row.append(slider(`#${i + 1} радиус`, 0.1, 1.5, 0.05, r, (v) => {
                setSpineRadius(model, i, v);
                app.requestRebuild();
            }));
            const remove = button('✕', 'rm');
            remove.title = 'Удалить позвонок';
            remove.disabled = model.spine.length <= 2;
            remove.addEventListener('click', () => {
                removeSpineJoint(model, i);
                app.requestRebuild();
                render();
            });
            row.append(remove);
            container.append(row);
        });
        const add = button('+ Добавить позвонок', 'wide');
        add.addEventListener('click', () => {
            addSpineJoint(model);
            app.requestRebuild();
            render();
        });
        container.append(add);
        container.append(paramSlider('body', 'length', 'Длина тела', 1.5, 5.0, 0.1));
        container.append(paramSlider('body', 'arch', 'Изгиб спины', 0, 0.6, 0.02));

        // --- Ноги ---
        container.append(heading('Ноги'));
        container.append(paramSlider('legs', 'pairs', 'Пар ног', 0, 3, 1));
        container.append(paramSlider('legs', 'length', 'Длина', 0.6, 2.5, 0.05));
        container.append(paramSlider('legs', 'thickness', 'Толщина', 0.12, 0.6, 0.02));
        container.append(paramSlider('legs', 'spread', 'Разнос', 0, 0.8, 0.02));
        container.append(paramSlider('legs', 'splay', 'Изгиб колена', 0, 0.5, 0.02));

        // --- Руки ---
        container.append(heading('Руки'));
        const armsToggle = button(model.arms.enabled ? 'Руки: вкл' : 'Руки: выкл', 'wide');
        armsToggle.addEventListener('click', () => {
            setParam(model, 'arms', 'enabled', !model.arms.enabled);
            app.requestRebuild();
            render();
        });
        container.append(armsToggle);
        if (model.arms.enabled) {
            container.append(paramSlider('arms', 'length', 'Длина рук', 0.6, 2.0, 0.05));
            container.append(paramSlider('arms', 'thickness', 'Толщина рук', 0.1, 0.5, 0.02));
        }

        // --- Голова ---
        container.append(heading('Голова'));
        container.append(paramSlider('head', 'size', 'Размер', 0.2, 1.2, 0.02));
        container.append(paramSlider('head', 'length', 'Вынос (шея)', 0.2, 1.6, 0.05));
        container.append(paramSlider('head', 'lift', 'Подъём', -0.4, 0.8, 0.02));

        // --- Глаза ---
        container.append(heading('Глаза'));
        container.append(paramSlider('eyes', 'size', 'Размер', 0.05, 0.35, 0.01));
        container.append(paramSlider('eyes', 'spacing', 'Разнос', 0.1, 0.7, 0.02));
        container.append(paramSlider('eyes', 'height', 'Высота', -0.2, 0.6, 0.02));
        container.append(paramSlider('eyes', 'forward', 'Вынос вперёд', 0.1, 0.8, 0.02));

        // --- Рот ---
        container.append(heading('Рот'));
        const mouthToggle = button(model.mouth.enabled ? 'Рот: вкл' : 'Рот: выкл', 'wide');
        mouthToggle.addEventListener('click', () => {
            setParam(model, 'mouth', 'enabled', !model.mouth.enabled);
            app.requestRebuild();
            render();
        });
        container.append(mouthToggle);
        if (model.mouth.enabled) {
            container.append(paramSlider('mouth', 'width', 'Ширина', 0.1, 0.9, 0.02));
            container.append(paramSlider('mouth', 'height', 'Опускание', 0, 0.5, 0.02));
            container.append(paramSlider('mouth', 'depth', 'Глубина', 0.1, 0.6, 0.02));
        }

        // --- Поверхность ---
        container.append(heading('Поверхность (marching cubes)'));
        container.append(slider('Разрешение', 16, 72, 1, app.settings.resolution, (v) => {
            app.settings.resolution = Math.round(v);
            app.requestRebuild();
        }));
        container.append(slider('Изозначение', 0.5, 2.0, 0.05, app.settings.isolevel, (v) => {
            app.settings.isolevel = v;
            app.requestRebuild();
        }));

        // --- Анимация (вживую, без перестройки) ---
        container.append(heading('Анимация'));
        container.append(slider('Амплитуда', 0, 0.5, 0.02, app.settings.amplitude, (v) => {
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
