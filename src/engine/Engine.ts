import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { Spider } from './Spider';
import { Terrain } from './Terrain';

export class Engine {
    container: HTMLElement;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    composer: EffectComposer;
    clock: THREE.Clock;
    
    spider!: Spider;
    terrain!: Terrain;
    spotLight!: THREE.SpotLight;
    
    keys = { w: false, a: false, s: false, d: false, x: false, z: false };
    cameraOffset = new THREE.Vector3(0, 30, -60);
    
    animationFrameId: number = 0;

    constructor(container: HTMLElement) {
        this.container = container;
        
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;

        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x020203, 0.012);

        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        
        this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));

        this.clock = new THREE.Clock();

        this.init();
    }

    init() {
        // LIGHTING
        this.scene.add(new THREE.AmbientLight(0x11111a, 0.8));

        const hemiLight = new THREE.HemisphereLight(0x223344, 0x050505, 1.2);
        this.scene.add(hemiLight);

        this.spotLight = new THREE.SpotLight(0xffeedd, 2000);
        this.spotLight.angle = 1.2;
        this.spotLight.penumbra = 0.8;
        this.spotLight.castShadow = true;
        this.spotLight.shadow.mapSize.width = 2048;
        this.spotLight.shadow.mapSize.height = 2048;
        this.spotLight.shadow.bias = -0.0005;
        this.scene.add(this.spotLight);
        this.scene.add(this.spotLight.target);

        this.terrain = new Terrain(this.scene);
        this.spider = new Spider(this.scene, this.spotLight, this.terrain);

        this.bindEvents();
        this.animate();
    }

    resizeObserver: ResizeObserver | null = null;

    bindEvents() {
        window.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
        
        this.resizeObserver = new ResizeObserver(() => this.onResize());
        this.resizeObserver.observe(this.container);
    }

    unbindEvents() {
        window.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
        
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
    }

    onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if(this.keys.hasOwnProperty(k)) this.keys[k as keyof typeof this.keys] = true;
    }

    onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if(this.keys.hasOwnProperty(k)) this.keys[k as keyof typeof this.keys] = false;
    }

    onResize = () => {
        if (!this.container) return;
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        this.composer.setSize(width, height);
    }

    animate = () => {
        this.animationFrameId = requestAnimationFrame(this.animate);
        
        const time = this.clock.getElapsedTime();
        const dt = Math.min(this.clock.getDelta(), 0.1); 

        this.spider.update(dt, time, this.keys);

        // Spotlight hovering above spider
        this.spotLight.position.x = this.spider.pos.x;
        this.spotLight.position.z = this.spider.pos.z;
        this.spotLight.position.y = 100;
        this.spotLight.target = this.spider.root;

        // DYNAMIC CAMERA
        const idealCamPos = this.cameraOffset.clone();
        idealCamPos.applyAxisAngle(new THREE.Vector3(0,1,0), this.spider.root.rotation.y);
        idealCamPos.add(this.spider.pos);

        if(this.keys.z) { // Attack shake
            idealCamPos.x += (Math.random()-0.5) * 2;
            idealCamPos.y += (Math.random()-0.5) * 2;
            idealCamPos.z += (Math.random()-0.5) * 2;
        }

        this.camera.position.lerp(idealCamPos, 0.05);
        this.camera.lookAt(this.spider.pos.clone().add(new THREE.Vector3(0, 5, 0)));

        this.composer.render();
    }

    dispose() {
        cancelAnimationFrame(this.animationFrameId);
        this.unbindEvents();
        this.renderer.dispose();
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
}
