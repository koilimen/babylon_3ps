// Связующий слой Babylon: собирает сцену конструктора из чистых модулей.
// Конвейер при правке: параметры -> геометрия -> поле -> marching cubes ->
// дерево костей -> скелет + скиннинг -> меш (+ глаза-сферы). Анимация: каждый
// кадр позирует кости (GPU-скиннинг деформирует меш). Перестройка топологии —
// только при изменении формы (debounce).

import * as BABYLON from 'babylonjs';

import { buildCreature } from './creature-build.js';
import { buildField, sampleField } from './scalar-field.js';
import { polygonize } from './marching-cubes.js';
import { flattenBones, bonePositions } from './creature-bones.js';
import { computeBoneWeights } from './skinning.js';
import { poseCreature } from './animation.js';

export function createCreatureApp(canvas, model, options = {}) {
    const engine = new BABYLON.Engine(canvas, true);
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.08, 0.09, 0.13, 1);

    // 3/4 спереди: видны морда, бок и ноги стоящего существа.
    const camera = new BABYLON.ArcRotateCamera('cam', Math.PI * 0.3, 1.2, 13, new BABYLON.Vector3(0, 0.95, 0), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 5;
    camera.upperRadiusLimit = 40;
    camera.wheelDeltaPercentage = 0.01;

    const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0.3, 1, 0.4), scene);
    hemi.intensity = 0.85;
    const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
    dir.intensity = 0.5;

    // Земля, на которой «стоит» существо (y = 0).
    const ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 40, height: 40 }, scene);
    const groundMat = new BABYLON.StandardMaterial('groundMat', scene);
    groundMat.diffuseColor = new BABYLON.Color3(0.12, 0.13, 0.18);
    groundMat.specularColor = new BABYLON.Color3(0, 0, 0);
    ground.material = groundMat;

    const material = new BABYLON.StandardMaterial('creatureMat', scene);
    material.diffuseColor = new BABYLON.Color3(0.72, 0.46, 0.86);
    material.specularColor = new BABYLON.Color3(0.25, 0.25, 0.3);
    // Нормали задаём из градиента поля, отбраковку граней отключаем (виндинг MC
    // может быть «изнаночным» относительно нормалей).
    material.backFaceCulling = false;

    const eyeMat = new BABYLON.StandardMaterial('eyeMat', scene);
    eyeMat.diffuseColor = new BABYLON.Color3(0.04, 0.04, 0.06);
    eyeMat.specularColor = new BABYLON.Color3(0.9, 0.9, 1.0);
    eyeMat.specularPower = 64;
    eyeMat.emissiveColor = new BABYLON.Color3(0.02, 0.02, 0.05);

    const settings = {
        resolution: options.resolution ?? 56,
        isolevel: options.isolevel ?? 1.0,
        amplitude: options.amplitude ?? 0.18,
        speed: options.speed ?? 2,
        playing: true,
    };

    let mesh = null;
    let skeleton = null;
    let bones = [];          // Babylon.Bone[]
    let boneInfo = [];       // описания костей (kind/side/pairIndex) — для анимации
    let eyeMeshes = [];

    function disposeCurrent() {
        if (mesh) { mesh.dispose(); mesh = null; }
        if (skeleton) { skeleton.dispose(); skeleton = null; }
        for (const e of eyeMeshes) e.dispose();
        eyeMeshes = [];
        bones = [];
        boneInfo = [];
    }

    // Скелет-дерево: одна кость на сустав; локальная матрица = смещение от
    // родителя (bind-поза, в ней меш не деформирован). Конечности крепятся к
    // позвонку attachIndex.
    function buildSkeleton(boneDescs) {
        skeleton = new BABYLON.Skeleton('creatureSkel', 'skel', scene);
        bones = [];
        for (const d of boneDescs) {
            const parent = d.parentIndex >= 0 ? bones[d.parentIndex] : null;
            const pp = d.parentIndex >= 0 ? boneDescs[d.parentIndex] : { x: 0, y: 0, z: 0 };
            const local = BABYLON.Matrix.Translation(d.x - pp.x, d.y - pp.y, d.z - pp.z);
            bones.push(new BABYLON.Bone(d.name, skeleton, parent, local));
        }
    }

    // Глаза — отдельные сферы, привязанные к кости головы (двигаются с головой).
    function buildEyes(eyes) {
        for (const eye of eyes) {
            const sphere = BABYLON.MeshBuilder.CreateSphere(`eye`, { diameter: eye.radius * 2, segments: 12 }, scene);
            sphere.material = eyeMat;
            const headBone = bones[eye.headBoneIndex];
            const headDesc = boneInfo[eye.headBoneIndex];
            if (headBone && headDesc) {
                sphere.attachToBone(headBone, mesh);
                // Положение относительно кости головы (в bind кость без вращения).
                sphere.position = new BABYLON.Vector3(eye.x - headDesc.x, eye.y - headDesc.y, eye.z - headDesc.z);
            } else {
                sphere.position = new BABYLON.Vector3(eye.x, eye.y, eye.z);
            }
            eyeMeshes.push(sphere);
        }
    }

    function rebuild() {
        disposeCurrent();

        const built = buildCreature(model);
        const field = buildField(built);
        const { positions, indices, normals } = polygonize(
            (x, y, z) => sampleField(field, x, y, z),
            field.bounds,
            { resolution: settings.resolution, isolevel: settings.isolevel },
        );
        if (positions.length === 0) return; // поверхности нет — рисовать нечего

        boneInfo = flattenBones(built);
        buildSkeleton(boneInfo);

        const bpos = bonePositions(boneInfo);
        const influencers = Math.min(4, bpos.length);
        const { matricesIndices, matricesWeights } = computeBoneWeights(positions, bpos, { influencers });

        mesh = new BABYLON.Mesh('creature', scene);
        const vd = new BABYLON.VertexData();
        vd.positions = positions;
        vd.indices = indices;
        vd.normals = normals;
        vd.matricesIndices = matricesIndices;
        vd.matricesWeights = matricesWeights;
        vd.applyToMesh(mesh);
        mesh.material = material;
        mesh.skeleton = skeleton;
        mesh.numBoneInfluencers = influencers;

        buildEyes(built.eyes);
    }

    rebuild();

    // Перестройка формы с дебаунсом (топология меняется только на правках).
    let pending = null;
    function requestRebuild() {
        if (pending) clearTimeout(pending);
        pending = setTimeout(() => { pending = null; rebuild(); }, 120);
    }

    let time = 0;
    let restApplied = false;
    scene.onBeforeRenderObservable.add(() => {
        if (bones.length === 0) return;
        if (!settings.playing) {
            // Один раз вернуть кости в bind-позу, чтобы существо замерло ровно.
            if (!restApplied) {
                for (const b of bones) b.setYawPitchRoll(0, 0, 0, BABYLON.Space.LOCAL);
                restApplied = true;
            }
            return;
        }
        restApplied = false;
        time += engine.getDeltaTime() / 1000;
        const poses = poseCreature(time, boneInfo, settings);
        for (let i = 0; i < bones.length; i++) {
            bones[i].setYawPitchRoll(poses[i].yaw, poses[i].pitch, poses[i].roll, BABYLON.Space.LOCAL);
        }
    });

    const onResize = () => engine.resize();

    function start() {
        window.addEventListener('resize', onResize);
        engine.runRenderLoop(() => scene.render());
        // Канвас может ещё «доразложиться» после конструктора движка — выровняем
        // размер на следующем кадре, чтобы рендер был в полном разрешении.
        requestAnimationFrame(() => engine.resize());
    }

    function dispose() {
        window.removeEventListener('resize', onResize);
        if (pending) clearTimeout(pending);
        engine.stopRenderLoop();
        scene.dispose();
        engine.dispose();
    }

    return {
        engine, scene, settings, rebuild, requestRebuild, start, dispose,
        getMesh: () => mesh, getBones: () => bones, getBoneInfo: () => boneInfo,
    };
}
