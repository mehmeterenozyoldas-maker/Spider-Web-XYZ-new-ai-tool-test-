import * as THREE from 'three';

export class Terrain {
    mesh: THREE.Mesh;
    geometry: THREE.PlaneGeometry;

    constructor(scene: THREE.Scene) {
        this.geometry = new THREE.PlaneGeometry(600, 600, 150, 150);
        this.geometry.rotateX(-Math.PI / 2);

        const pos = this.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const y = this.calculateHeight(x, z);
            pos.setY(i, y);
        }
        this.geometry.computeVertexNormals();

        // Procedural Ground Texture for Optical Flow
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#080808'; ctx.fillRect(0,0,512,512);
        for(let i=0; i<2000; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? '#111' : '#040404';
            ctx.beginPath();
            ctx.arc(Math.random()*512, Math.random()*512, Math.random()*4, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.strokeStyle = '#151515'; ctx.lineWidth = 2;
        ctx.strokeRect(0,0,512,512);
        
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(150, 150);

        const material = new THREE.MeshStandardMaterial({ 
            color: 0x555555, 
            map: tex,
            roughness: 0.95,
            metalness: 0.05,
            flatShading: true
        });

        this.mesh = new THREE.Mesh(this.geometry, material);
        this.mesh.receiveShadow = true;
        scene.add(this.mesh);

        // Add some rocks/debris
        const rockGeo = new THREE.DodecahedronGeometry(1, 1);
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
        const rockInstanced = new THREE.InstancedMesh(rockGeo, rockMat, 5000);
        const dummy = new THREE.Object3D();
        for(let i=0; i<5000; i++) {
            const x = (Math.random() - 0.5) * 580;
            const z = (Math.random() - 0.5) * 580;
            const y = this.calculateHeight(x, z);
            const scale = Math.random() * 2.0 + 0.5;
            dummy.position.set(x, y, z);
            dummy.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
            dummy.scale.set(scale, scale, scale);
            dummy.updateMatrix();
            rockInstanced.setMatrixAt(i, dummy.matrix);
        }
        rockInstanced.receiveShadow = true;
        rockInstanced.castShadow = true;
        scene.add(rockInstanced);
    }

    calculateHeight(x: number, z: number): number {
        // Complex noise function using sine waves for uneven terrain
        let y = Math.sin(x * 0.05) * Math.cos(z * 0.05) * 3.0;
        y += Math.sin(x * 0.1 + z * 0.2) * 1.5;
        y += Math.sin(x * 0.3 - z * 0.1) * 0.5;
        return y;
    }

    getHeightAt(x: number, z: number): number {
        return this.calculateHeight(x, z);
    }
}
