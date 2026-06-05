import * as BABYLON from 'babylonjs';

// Инициализация движка
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);

// Настройка камеры - ArcRotateCamera для слежения за игроком
const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 3, 15, new BABYLON.Vector3(0, 5, 0), scene);
camera.attachControl(canvas, true);
camera.upperBetaLimit = Math.PI / 2.2;
camera.lowerRadiusLimit = 5;
camera.upperRadiusLimit = 25;

// Слушатель mousemove для вращения камеры
canvas.addEventListener('mousemove', (e) => {
    if (canvas.contains(e.relatedTarget) || canvas === e.target) {
        const sensitivity = 0.002;
        camera.alpha -= e.movementX * sensitivity;
        camera.beta -= e.movementY * sensitivity;
    }
});
// Обработчики для захвата курсора
canvas.addEventListener('click', () => {
    if (!document.pointerLockElement) {
        canvas.requestPointerLock();
    }
});
// Создание света
const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);
light.intensity = 0.7;

const dirLight = new BABYLON.DirectionalLight("dirLight", new BABYLON.Vector3(-1, -2, -1), scene);
dirLight.position = new BABYLON.Vector3(20, 40, 10);
dirLight.intensity = 0.5;

// Создание плоскости (земли)
const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 100, height: 100 }, scene);
const groundMaterial = new BABYLON.StandardMaterial("groundMat", scene);
groundMaterial.diffuseColor = new BABYLON.Color3(0.3, 0.6, 0.3);
groundMaterial.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
ground.material = groundMaterial;

// Создание капсулы (игрока)
const player = BABYLON.MeshBuilder.CreateCapsule("player", { height: 2, tessellation: 16 }, scene);
player.position = new BABYLON.Vector3(0, 1, 0);

const playerMaterial = new BABYLON.StandardMaterial("playerMat", scene);
playerMaterial.diffuseColor = new BABYLON.Color3(0.8, 0.2, 0.2);
playerMaterial.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3);
player.material = playerMaterial;

// Создание объектов в сцене
function createBox(x, y, z, width, height, depth, color, name) {
    const box = BABYLON.MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    box.position = new BABYLON.Vector3(x, y + height / 2, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
    box.material = material;

    return box;
}

// Кубы-препятствия
createBox(5, 0, 5, 2, 2, 2, new BABYLON.Color3(0.6, 0.4, 0.2), "box1");
createBox(-8, 0, 3, 3, 3, 3, new BABYLON.Color3(0.4, 0.5, 0.7), "box2");
createBox(3, 0, -8, 2, 1.5, 2, new BABYLON.Color3(0.7, 0.3, 0.4), "box3");
createBox(-5, 0, -5, 4, 2, 1, new BABYLON.Color3(0.5, 0.6, 0.3), "box4");
createBox(7, 0, -3, 2, 4, 2, new BABYLON.Color3(0.8, 0.5, 0.1), "box5");
createBox(-10, 0, -8, 2, 2, 2, new BABYLON.Color3(0.3, 0.7, 0.6), "box6");
createBox(-12, 0, 6, 3, 1.5, 3, new BABYLON.Color3(0.6, 0.2, 0.8), "box7");
createBox(10, 0, 8, 2, 3, 2, new BABYLON.Color3(0.9, 0.3, 0.5), "box8");
createBox(0, 0, 12, 3, 2, 3, new BABYLON.Color3(0.4, 0.4, 0.8), "box9");
createBox(12, 0, -5, 2, 2, 2, new BABYLON.Color3(0.7, 0.6, 0.2), "box10");

// Цилиндры
function createCylinder(x, y, z, radius, height, color, name) {
    const cylinder = BABYLON.MeshBuilder.CreateCylinder(name, { radius, height }, scene);
    cylinder.position = new BABYLON.Vector3(x, y + height / 2, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3);
    cylinder.material = material;

    return cylinder;
}

createCylinder(8, 0, 0, 1, 4, new BABYLON.Color3(0.5, 0.3, 0.9), "cyl1");
createCylinder(-6, 0, -10, 1.5, 3, new BABYLON.Color3(0.3, 0.8, 0.4), "cyl2");
createCylinder(-15, 0, 0, 1, 5, new BABYLON.Color3(0.9, 0.7, 0.3), "cyl3");

// Конусы - используем polyhedron с типом 1 (конусоидальная форма)
function createCone(x, y, z, radius, height, color, name) {
    const cone = BABYLON.MeshBuilder.CreatePolyhedron(name, { size: radius, height: height, type: 1, subdiv: 4 }, scene);
    cone.position = new BABYLON.Vector3(x, y + height / 2, z);
    cone.rotation.x = Math.PI / 2;

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
    cone.material = material;

    return cone;
}

createCone(15, 0, 5, 1, 3, new BABYLON.Color3(0.8, 0.2, 0.3), "cone1");
createCone(-18, 0, -3, 1.5, 4, new BABYLON.Color3(0.2, 0.6, 0.9), "cone2");

// Сферы
function createSphere(x, y, z, radius, color, name) {
    const sphere = BABYLON.MeshBuilder.CreateSphere(name, { radius }, scene);
    sphere.position = new BABYLON.Vector3(x, y + radius, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.4, 0.4, 0.4);
    sphere.material = material;

    return sphere;
}

createSphere(5, 0, 15, 1.5, new BABYLON.Color3(0.9, 0.4, 0.8), "sphere1");
createSphere(-20, 0, 8, 2, new BABYLON.Color3(0.4, 0.7, 0.5), "sphere2");
createSphere(-22, 0, -12, 1, new BABYLON.Color3(0.7, 0.2, 0.6), "sphere3");

// Пирамиды
function createPolyhedron(x, y, z, size, color, name) {
    const polyhedron = BABYLON.MeshBuilder.CreatePolyhedron(name, { size }, scene);
    polyhedron.position = new BABYLON.Vector3(x, y + size / 2, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25);
    polyhedron.material = material;

    return polyhedron;
}

createPolyhedron(20, 0, -8, 2.5, new BABYLON.Color3(0.3, 0.5, 0.8), "poly1");
createPolyhedron(18, 0, 12, 2, new BABYLON.Color3(0.9, 0.5, 0.2), "poly2");

// Торы
function createTorus(x, y, z, diameter, thickness, color, name) {
    const torus = BABYLON.MeshBuilder.CreateTorus(name, { diameter, thickness }, scene);
    torus.position = new BABYLON.Vector3(x, y + thickness, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3);
    torus.material = material;

    return torus;
}

createTorus(-5, 0, 18, 2, 0.5, new BABYLON.Color3(0.8, 0.3, 0.2), "torus1");
createTorus(10, 0, -15, 1.5, 0.4, new BABYLON.Color3(0.2, 0.8, 0.7), "torus2");

// Светящиеся объекты (для декорации)
function createGlowingSphere(x, y, z, radius, color, name) {
    const sphere = BABYLON.MeshBuilder.CreateSphere(name, { radius }, scene);
    sphere.position = new BABYLON.Vector3(x, y + radius, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.emissiveColor = color;
    sphere.material = material;

    return sphere;
}

createGlowingSphere(0, 5, 0, 1, new BABYLON.Color3(1, 0.8, 0.2), "glow1");
createGlowingSphere(-10, 6, 10, 0.8, new BABYLON.Color3(0.2, 0.8, 1), "glow2");
createGlowingSphere(15, 7, -5, 0.6, new BABYLON.Color3(1, 0.2, 0.8), "glow3");

// Физика игрока
const physics = {
    velocity: new BABYLON.Vector3(0, 0, 0),
    speed: 8,
    jumpForce: 15,
    gravity: 30,
    onGround: false
};

// Управление клавишами
const keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false
};

// Обработчики событий клавиатуры
window.addEventListener('keydown', (e) => {
    switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
            keys.forward = true;
            break;
        case 'KeyS':
        case 'ArrowDown':
            keys.backward = true;
            break;
        case 'KeyA':
        case 'ArrowLeft':
            keys.left = true;
            break;
        case 'KeyD':
        case 'ArrowRight':
            keys.right = true;
            break;
        case 'Space':
            if (physics.onGround) {
                physics.velocity.y = physics.jumpForce;
                physics.onGround = false;
            }
            break;
    }
});

window.addEventListener('keyup', (e) => {
    switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
            keys.forward = false;
            break;
        case 'KeyS':
        case 'ArrowDown':
            keys.backward = false;
            break;
        case 'KeyA':
        case 'ArrowLeft':
            keys.left = false;
            break;
        case 'KeyD':
        case 'ArrowRight':
            keys.right = false;
            break;
    }
});

// Игровой цикл
scene.registerBeforeRender(() => {
    // Слежение камеры за игроком - обновляем позицию цели
    camera.target = player.position;

    // Получаем вектор от камеры к игроку
    const cameraToPlayer = player.position.clone().subtract(camera.position);
    cameraToPlayer.y = 0; // игнорируем вертикальную составляющую
    cameraToPlayer.normalize();

    // Горизонтальное движение относительно камеры
    const moveSpeed = physics.speed * 0.05;

    // Вектор "вперед" - это направление от камеры к игроку
    const forwardDirection = cameraToPlayer;

    // Вектор "влево" - перпендикулярный вектор (поворот на 90 градусов)
    const leftDirection = new BABYLON.Vector3(-forwardDirection.z, 0, forwardDirection.x);

    // Формируем направление движения
    const direction = new BABYLON.Vector3(0, 0, 0);

    if (keys.forward) direction.addInPlace(forwardDirection);
    if (keys.backward) direction.addInPlace(forwardDirection.scale(-1));
    if (keys.left) direction.addInPlace(leftDirection);
    if (keys.right) direction.addInPlace(leftDirection.scale(-1));

    // Нормализация направления для равной скорости по диагонали
    if (direction.length() > 0) {
        direction.normalize();
        direction.scaleInPlace(moveSpeed);

        // Поворот игрока в направлении движения
        const angle = Math.atan2(direction.x, direction.z);
        player.rotation.y = angle;

        // Применение движения
        player.position.x += direction.x;
        player.position.z += direction.z;
    }

    // Гравитация и вертикальное движение
    physics.velocity.y -= physics.gravity * 0.05;
    player.position.y += physics.velocity.y * 0.05;

    // Проверка столкновения с землей
    if (player.position.y <= 1) {
        player.position.y = 1;
        physics.velocity.y = 0;
        physics.onGround = true;
    } else {
        physics.onGround = false;
    }
});

// Ресайз канваса
window.addEventListener('resize', () => {
    engine.resize();
});

// Запуск игрового цикла
engine.runRenderLoop(() => {
    scene.render();
});
