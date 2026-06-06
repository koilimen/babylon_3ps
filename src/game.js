// Связующий слой: собирает Babylon-сцену из чистых модулей логики и данных.
// Единственный модуль, импортирующий Babylon. Жизненный цикл (init/start/dispose)
// и обработка ошибок инициализации сосредоточены здесь.

import * as BABYLON from 'babylonjs';

import { CONFIG } from './config.js';
import { SCENE_OBJECTS, GLOWING_OBJECTS, computeAABB } from './scene-data.js';
import { createInputState, setupInput } from './input.js';
import { horizontalForward, computeMovement } from './physics.js';
import { stepPlayer } from './collision.js';
import { assertCanvas } from './dom-guards.js';

export { assertCanvas };

function color3(rgb) {
    return new BABYLON.Color3(rgb[0], rgb[1], rgb[2]);
}

// Создаёт меш препятствия по его декларативному описанию.
function createMesh(o, scene) {
    switch (o.type) {
        case 'box':
            return BABYLON.MeshBuilder.CreateBox(o.name, { width: o.width, height: o.height, depth: o.depth }, scene);
        case 'cylinder':
            return BABYLON.MeshBuilder.CreateCylinder(o.name, { radius: o.radius, height: o.height }, scene);
        case 'cone': {
            const mesh = BABYLON.MeshBuilder.CreatePolyhedron(o.name, { size: o.radius, height: o.height, type: 1, subdiv: 4 }, scene);
            mesh.rotation.x = Math.PI / 2;
            return mesh;
        }
        case 'sphere':
            return BABYLON.MeshBuilder.CreateSphere(o.name, { radius: o.radius }, scene);
        case 'polyhedron':
            return BABYLON.MeshBuilder.CreatePolyhedron(o.name, { size: o.size }, scene);
        case 'torus':
            return BABYLON.MeshBuilder.CreateTorus(o.name, { diameter: o.diameter, thickness: o.thickness }, scene);
        default:
            throw new Error(`Unknown scene object type: ${o.type}`);
    }
}

// Вертикальный сдвиг меша так, чтобы основание объекта стояло на y (как в AABB).
function meshCenterY(o) {
    switch (o.type) {
        case 'box': return o.y + o.height / 2;
        case 'cylinder':
        case 'cone': return o.y + o.height / 2;
        case 'sphere': return o.y + o.radius;
        case 'polyhedron': return o.y + o.size / 2;
        case 'torus': return o.y + o.thickness;
        default: throw new Error(`Unknown scene object type: ${o.type}`);
    }
}

// Замораживает статичный меш и его материал — статика не пересчитывает мировую
// матрицу каждый кадр и не перекомпилирует материал.
function freezeStatic(mesh) {
    mesh.freezeWorldMatrix();
    if (mesh.material) mesh.material.freeze();
}

export function createGame(canvas, deps = {}) {
    const win = deps.window || window;
    const doc = deps.document || document;

    assertCanvas(canvas);

    let engine;
    try {
        engine = new BABYLON.Engine(canvas, true);
    } catch (err) {
        throw new Error(`Не удалось инициализировать движок Babylon: ${err.message}`);
    }

    const scene = new BABYLON.Scene(engine);
    // Игре не нужен picking по движению мыши — отключаем лишний рейкаст.
    scene.skipPointerMovePicking = true;

    // Камера. attachControl НЕ вызывается: вращение делается вручную в input.js
    // (единственный источник, чтобы не было двойного вращения).
    const camera = new BABYLON.ArcRotateCamera(
        'camera', CONFIG.camera.startAlpha, CONFIG.camera.startBeta, CONFIG.camera.startRadius,
        new BABYLON.Vector3(0, 5, 0), scene,
    );
    camera.lowerRadiusLimit = CONFIG.camera.lowerRadiusLimit;
    camera.upperRadiusLimit = CONFIG.camera.upperRadiusLimit;

    // Свет.
    const hemi = new BABYLON.HemisphericLight('light', new BABYLON.Vector3(0, 1, 0), scene);
    hemi.intensity = CONFIG.lighting.hemisphericIntensity;
    const dir = new BABYLON.DirectionalLight('dirLight', new BABYLON.Vector3(-1, -2, -1), scene);
    dir.position = new BABYLON.Vector3(20, 40, 10);
    dir.intensity = CONFIG.lighting.directionalIntensity;

    // Земля (статика).
    const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: CONFIG.world.groundSize, height: CONFIG.world.groundSize }, scene);
    const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
    groundMat.diffuseColor = new BABYLON.Color3(0.3, 0.6, 0.3);
    groundMat.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
    ground.material = groundMat;
    freezeStatic(ground);

    // Игрок (капсула). Размеры берутся из CONFIG — те же, что и для коллизии.
    const player = BABYLON.MeshBuilder.CreateCapsule('player', { height: CONFIG.player.height, radius: CONFIG.player.radius, tessellation: 16 }, scene);
    player.position = new BABYLON.Vector3(CONFIG.player.startPosition.x, CONFIG.player.startPosition.y, CONFIG.player.startPosition.z);
    const playerMat = new BABYLON.StandardMaterial('playerMat', scene);
    playerMat.diffuseColor = color3([CONFIG.player.color.r, CONFIG.player.color.g, CONFIG.player.color.b]);
    playerMat.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3);
    player.material = playerMat;

    // Препятствия из декларативных данных + их коллизионные коробки.
    const colliders = [];
    for (const o of SCENE_OBJECTS) {
        const mesh = createMesh(o, scene);
        mesh.position = new BABYLON.Vector3(o.x, meshCenterY(o), o.z);
        const mat = new BABYLON.StandardMaterial(`${o.name}Mat`, scene);
        mat.diffuseColor = color3(o.color);
        mat.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25);
        mesh.material = mat;
        freezeStatic(mesh);
        colliders.push(computeAABB(o));
    }

    // Декоративные светящиеся сферы (без коллизий, статика).
    for (const g of GLOWING_OBJECTS) {
        const sphere = BABYLON.MeshBuilder.CreateSphere(g.name, { radius: g.radius }, scene);
        sphere.position = new BABYLON.Vector3(g.x, g.y, g.z);
        const mat = new BABYLON.StandardMaterial(`${g.name}Mat`, scene);
        mat.emissiveColor = color3(g.color);
        sphere.material = mat;
        freezeStatic(sphere);
    }

    // Состояние ввода и физики.
    const input = createInputState();
    const physics = { velocityY: 0, onGround: false };

    const disposeInput = setupInput({
        window: win,
        document: doc,
        canvas,
        input,
        camera,
        config: CONFIG,
        onJump: () => {
            if (physics.onGround) {
                physics.velocityY = CONFIG.physics.jumpForce;
                physics.onGround = false;
            }
        },
    });

    // Полуразмеры коллизии игрока — единый источник из CONFIG.
    const half = { x: CONFIG.player.radius, y: CONFIG.player.height / 2, z: CONFIG.player.radius };

    // Переиспользуемые векторы — без аллокаций в кадровом цикле.
    const forward = { x: 0, y: 0, z: 0 };
    const move = { x: 0, z: 0, angle: 0, moved: false };

    const update = () => {
        camera.target = player.position;

        const dt = Math.min(engine.getDeltaTime() / 1000, CONFIG.physics.maxDeltaTime);

        horizontalForward(camera.position, player.position, forward);
        computeMovement(forward, input, CONFIG.physics.moveSpeed * dt, move);
        if (move.moved) player.rotation.y = move.angle;

        const result = stepPlayer(player.position, physics.velocityY, half, move, colliders, CONFIG, dt);
        physics.velocityY = result.velocityY;
        physics.onGround = result.onGround;
    };
    scene.onBeforeRenderObservable.add(update);

    const onResize = () => engine.resize();

    function start() {
        win.addEventListener('resize', onResize);
        engine.runRenderLoop(() => scene.render());
    }

    function dispose() {
        win.removeEventListener('resize', onResize);
        disposeInput();
        engine.stopRenderLoop();
        scene.dispose();
        engine.dispose();
    }

    return { engine, scene, camera, player, colliders, start, dispose };
}
