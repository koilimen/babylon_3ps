// Связующий слой Babylon: собирает сцену конструктора из чистых модулей.
// Конвейер при правке: поле -> marching cubes -> веса костей -> меш + скелет.
// Анимация: каждый кадр позирует кости (GPU-скиннинг деформирует меш).
// Перестройка топологии — только при изменении формы (debounce).

import * as BABYLON from 'babylonjs';

import { fieldAt, fieldBounds } from './scalar-field.js';
import { jointPositions } from './creature-model.js';
import { polygonize } from './marching-cubes.js';
import { computeBoneWeights } from './skinning.js';
import { poseAt } from './animation.js';

export function createCreatureApp(canvas, model, options = {}) {
    const engine = new BABYLON.Engine(canvas, true);
    const scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.08, 0.09, 0.13, 1);

    const camera = new BABYLON.ArcRotateCamera('cam', Math.PI / 2, Math.PI / 2.4, 9, BABYLON.Vector3.Zero(), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 4;
    camera.upperRadiusLimit = 30;
    camera.wheelDeltaPercentage = 0.01;

    const hemi = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0.3, 1, 0.4), scene);
    hemi.intensity = 0.85;
    const dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-1, -2, -1), scene);
    dir.intensity = 0.5;

    const material = new BABYLON.StandardMaterial('creatureMat', scene);
    material.diffuseColor = new BABYLON.Color3(0.72, 0.46, 0.86);
    material.specularColor = new BABYLON.Color3(0.25, 0.25, 0.3);
    // Виндинг треугольников MC может быть «изнаночным» относительно нормалей —
    // нормали мы задаём из градиента поля, а отбраковку граней отключаем.
    material.backFaceCulling = false;

    const settings = {
        resolution: options.resolution ?? 40,
        isolevel: options.isolevel ?? 1.0,
        amplitude: options.amplitude ?? 0.3,
        speed: options.speed ?? 3,
        phasePerBone: options.phasePerBone ?? 0.8,
        playing: true,
    };

    let mesh = null;
    let skeleton = null;
    let bones = [];

    function disposeCurrent() {
        if (mesh) { mesh.dispose(); mesh = null; }
        if (skeleton) { skeleton.dispose(); skeleton = null; }
        bones = [];
    }

    // Скелет: одна кость на сустав, цепочкой; локальная матрица = смещение от
    // родителя. Это и есть bind-поза (в ней меш не деформирован).
    function buildSkeleton() {
        skeleton = new BABYLON.Skeleton('creatureSkel', 'skel', scene);
        bones = [];
        const js = model.joints;
        let parent = null;
        for (let i = 0; i < js.length; i++) {
            const local = i === 0
                ? BABYLON.Matrix.Translation(js[0].x, js[0].y, js[0].z)
                : BABYLON.Matrix.Translation(js[i].x - js[i - 1].x, js[i].y - js[i - 1].y, js[i].z - js[i - 1].z);
            const bone = new BABYLON.Bone(`bone${i}`, skeleton, parent, local);
            bones.push(bone);
            parent = bone;
        }
    }

    function rebuild() {
        disposeCurrent();

        const bounds = fieldBounds(model);
        const { positions, indices, normals } = polygonize(
            (x, y, z) => fieldAt(x, y, z, model),
            bounds,
            { resolution: settings.resolution, isolevel: settings.isolevel },
        );
        if (positions.length === 0) return; // поверхности нет — рисовать нечего

        buildSkeleton();

        const jpos = jointPositions(model);
        const influencers = Math.min(2, jpos.length);
        const { matricesIndices, matricesWeights } = computeBoneWeights(positions, jpos, { influencers });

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
    }

    rebuild();

    // Перестройка формы с дебаунсом (топология меняется только на правках).
    let pending = null;
    function requestRebuild() {
        if (pending) clearTimeout(pending);
        pending = setTimeout(() => { pending = null; rebuild(); }, 120);
    }

    let time = 0;
    scene.onBeforeRenderObservable.add(() => {
        if (!settings.playing || bones.length === 0) return;
        time += engine.getDeltaTime() / 1000;
        const angles = poseAt(time, bones.length, settings);
        for (let i = 0; i < bones.length; i++) {
            bones[i].setYawPitchRoll(angles[i], 0, 0, BABYLON.Space.LOCAL);
        }
    });

    const onResize = () => engine.resize();

    function start() {
        window.addEventListener('resize', onResize);
        engine.runRenderLoop(() => scene.render());
    }

    function dispose() {
        window.removeEventListener('resize', onResize);
        if (pending) clearTimeout(pending);
        engine.stopRenderLoop();
        scene.dispose();
        engine.dispose();
    }

    return { engine, scene, settings, rebuild, requestRebuild, start, dispose, getMesh: () => mesh, getBones: () => bones };
}
