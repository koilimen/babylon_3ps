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

// Массив для хранения твердых объектов
const solidObjects = [];

// Создание объектов в сцене
function createBox(x, y, z, width, height, depth, color, name) {
    const box = BABYLON.MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    box.position = new BABYLON.Vector3(x, y + height / 2, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
    box.material = material;

    // Добавляем объект в массив твердых объектов с границами для коллизий
    solidObjects.push({
        type: 'box',
        name: name,
        min: new BABYLON.Vector3(x - width/2, y, z - depth/2),
        max: new BABYLON.Vector3(x + width/2, y + height, z + depth/2)
    });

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

// Цилиндры (упрощенно как AABB для коллизий)
function createCylinder(x, y, z, radius, height, color, name) {
    const cylinder = BABYLON.MeshBuilder.CreateCylinder(name, { radius, height }, scene);
    cylinder.position = new BABYLON.Vector3(x, y + height / 2, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3);
    cylinder.material = material;

    // Добавляем ограничивающую рамку (AABB)
    const halfSize = radius * 0.707; // квадратный корень из 2 для охвата
    solidObjects.push({
        type: 'cylinder',
        name: name,
        min: new BABYLON.Vector3(x - halfSize, y, z - halfSize),
        max: new BABYLON.Vector3(x + halfSize, y + height, z + halfSize)
    });

    return cylinder;
}

createCylinder(8, 0, 0, 1, 4, new BABYLON.Color3(0.5, 0.3, 0.9), "cyl1");
createCylinder(-6, 0, -10, 1.5, 3, new BABYLON.Color3(0.3, 0.8, 0.4), "cyl2");
createCylinder(-15, 0, 0, 1, 5, new BABYLON.Color3(0.9, 0.7, 0.3), "cyl3");

// Конусы (упрощенно как AABB для коллизий)
function createCone(x, y, z, radius, height, color, name) {
    const cone = BABYLON.MeshBuilder.CreatePolyhedron(name, { size: radius, height: height, type: 1, subdiv: 4 }, scene);
    cone.position = new BABYLON.Vector3(x, y + height / 2, z);
    cone.rotation.x = Math.PI / 2;

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2);
    cone.material = material;

    // Добавляем ограничивающую рамку (AABB)
    const halfSize = radius * 0.707;
    solidObjects.push({
        type: 'cone',
        name: name,
        min: new BABYLON.Vector3(x - halfSize, y, z - halfSize),
        max: new BABYLON.Vector3(x + halfSize, y + height, z + halfSize)
    });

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

    // Добавляем ограничивающую рамку (AABB) для сферы
    solidObjects.push({
        type: 'sphere',
        name: name,
        min: new BABYLON.Vector3(x - radius, y, z - radius),
        max: new BABYLON.Vector3(x + radius, y + radius * 2, z + radius)
    });

    return sphere;
}

createSphere(5, 0, 15, 1.5, new BABYLON.Color3(0.9, 0.4, 0.8), "sphere1");
createSphere(-20, 0, 8, 2, new BABYLON.Color3(0.4, 0.7, 0.5), "sphere2");
createSphere(-22, 0, -12, 1, new BABYLON.Color3(0.7, 0.2, 0.6), "sphere3");

// Пирамиды (упрощенно как AABB для коллизий)
function createPolyhedron(x, y, z, size, color, name) {
    const polyhedron = BABYLON.MeshBuilder.CreatePolyhedron(name, { size }, scene);
    polyhedron.position = new BABYLON.Vector3(x, y + size / 2, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.25, 0.25, 0.25);
    polyhedron.material = material;

    // Добавляем ограничивающую рамку (AABB)
    const halfSize = size * 0.707;
    solidObjects.push({
        type: 'polyhedron',
        name: name,
        min: new BABYLON.Vector3(x - halfSize, y, z - halfSize),
        max: new BABYLON.Vector3(x + halfSize, y + size, z + halfSize)
    });

    return polyhedron;
}

createPolyhedron(20, 0, -8, 2.5, new BABYLON.Color3(0.3, 0.5, 0.8), "poly1");
createPolyhedron(18, 0, 12, 2, new BABYLON.Color3(0.9, 0.5, 0.2), "poly2");

// Торы (упрощенно как AABB для коллизий)
function createTorus(x, y, z, diameter, thickness, color, name) {
    const torus = BABYLON.MeshBuilder.CreateTorus(name, { diameter, thickness }, scene);
    torus.position = new BABYLON.Vector3(x, y + thickness, z);

    const material = new BABYLON.StandardMaterial(name + "Mat", scene);
    material.diffuseColor = color;
    material.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3);
    torus.material = material;

    // Добавляем ограничивающую рамку (AABB)
    const outerRadius = diameter / 2 + thickness;
    solidObjects.push({
        type: 'torus',
        name: name,
        min: new BABYLON.Vector3(x - outerRadius, y, z - outerRadius),
        max: new BABYLON.Vector3(x + outerRadius, y + thickness * 2, z + outerRadius)
    });

    return torus;
}

createTorus(-5, 0, 18, 2, 0.5, new BABYLON.Color3(0.8, 0.3, 0.2), "torus1");
createTorus(10, 0, -15, 1.5, 0.4, new BABYLON.Color3(0.2, 0.8, 0.7), "torus2");

// Светящиеся объекты (не твердые, только для декорации)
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

// Функция проверки коллизий с твердыми объектами
function checkCollision(pos, radius, height) {
    const halfHeight = height / 2;
    
    for (const obj of solidObjects) {
        // Проверка AABB коллизии
        if (pos.x >= obj.min.x - radius && 
            pos.x <= obj.max.x + radius &&
            pos.z >= obj.min.z - radius && 
            pos.z <= obj.max.z + radius &&
            pos.y + halfHeight >= obj.min.y &&
            pos.y - halfHeight <= obj.max.y) {
            return true;
        }
    }
    return false;
}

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

    // Проверка коллизий с твердыми объектами
    const playerRadius = 0.5; // половина ширины игрока
    const playerHalfHeight = 1.0; // половина высоты игрока (высота 2)
    
    // Проверка коллизий с объектами
    let onAnyObject = false;
    
    for (const obj of solidObjects) {
        // Проверяем, находится ли игрок в пределах AABB объекта
        if (player.position.x >= obj.min.x - playerRadius && 
            player.position.x <= obj.max.x + playerRadius &&
            player.position.z >= obj.min.z - playerRadius && 
            player.position.z <= obj.max.z + playerRadius) {
            
            // Проверяем вертикальное столкновение
            const playerBottom = player.position.y - playerHalfHeight;
            const playerTop = player.position.y + playerHalfHeight;
            
            // Если игрок падает и касается верха объекта
            if (physics.velocity.y <= 0 && 
                playerBottom <= obj.max.y && 
                playerBottom >= obj.min.y - 0.2) {
                player.position.y = obj.max.y + playerHalfHeight;
                physics.velocity.y = 0;
                onAnyObject = true;
            }
            // Если игрок поднимается и ударяется о низ объекта
            else if (physics.velocity.y > 0 && 
                     playerTop >= obj.min.y && 
                     playerTop <= obj.max.y + 0.2) {
                player.position.y = obj.min.y - playerHalfHeight;
                physics.velocity.y = 0;
            }
        }
    }
    
    // Проверка столкновения с землей (если не на объекте)
    if (!onAnyObject) {
        if (player.position.y <= 1) {
            player.position.y = 1;
            physics.velocity.y = 0;
            physics.onGround = true;
        } else {
            physics.onGround = onAnyObject;
        }
    } else {
        physics.onGround = true;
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
