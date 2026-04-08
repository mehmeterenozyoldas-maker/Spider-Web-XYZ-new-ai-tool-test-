import * as THREE from 'three';
import { furVertexShader, furFragmentShader } from './Shaders';
import { Terrain } from './Terrain';

export class Spider {
    root: THREE.Group;
    pos: THREE.Vector3;
    velocity: THREE.Vector3;
    bodyPitch: number;
    bodyRoll: number;
    
    abdomen!: THREE.Group;
    carapace!: THREE.Group;
    leftFang!: THREE.Group;
    rightFang!: THREE.Group;
    legs: any[] = [];
    
    furMaterials: THREE.ShaderMaterial[] = [];
    spotLight: THREE.SpotLight;
    terrain: Terrain;

    // Metrics for UI
    metrics = {
        state: 'IDLE',
        speed: 0,
        stability: 100,
        gaitPhase: 0
    };

    constructor(scene: THREE.Scene, spotLight: THREE.SpotLight, terrain: Terrain) {
        this.root = new THREE.Group();
        scene.add(this.root);
        this.spotLight = spotLight;
        this.terrain = terrain;

        this.pos = new THREE.Vector3(0, 6.0, 0);
        this.velocity = new THREE.Vector3();
        this.bodyPitch = 0;
        this.bodyRoll = 0;

        this.buildAnatomy();
    }

    createPart(geometry: THREE.BufferGeometry, hairCount: number, baseColor: number, tipColor: number, scaleVar = 1.0) {
        const group = new THREE.Group();

        const skin = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.8 }));
        skin.castShadow = true; skin.receiveShadow = true;
        group.add(skin);

        if (hairCount > 0) {
            const furMat = new THREE.ShaderMaterial({
                uniforms: {
                    time: { value: 0 },
                    bodyVelocity: { value: new THREE.Vector3(0,0,0) },
                    lightPos: { value: this.spotLight.position },
                    colorBase: { value: new THREE.Color(baseColor) },
                    colorTip: { value: new THREE.Color(tipColor) }
                },
                vertexShader: furVertexShader, fragmentShader: furFragmentShader, side: THREE.DoubleSide
            });
            this.furMaterials.push(furMat);

            // Optimized geometry: 3-sided open cone (only 3 faces, 9 vertices)
            const hairGeo = new THREE.ConeGeometry(0.015, 0.7, 3, 1, true); 
            hairGeo.translate(0, 0.35, 0);

            const instanced = new THREE.InstancedMesh(hairGeo, furMat, hairCount);
            const dummy = new THREE.Object3D();
            const posAttr = geometry.attributes.position;
            const normAttr = geometry.attributes.normal;
            const indexAttr = geometry.index;

            for(let i=0; i<hairCount; i++) {
                let v = new THREE.Vector3();
                let n = new THREE.Vector3();

                if (indexAttr) {
                    // Pick a random triangle for perfectly even distribution
                    const faceIdx = Math.floor(Math.random() * (indexAttr.count / 3)) * 3;
                    const iA = indexAttr.getX(faceIdx);
                    const iB = indexAttr.getX(faceIdx + 1);
                    const iC = indexAttr.getX(faceIdx + 2);

                    const vA = new THREE.Vector3().fromBufferAttribute(posAttr, iA);
                    const vB = new THREE.Vector3().fromBufferAttribute(posAttr, iB);
                    const vC = new THREE.Vector3().fromBufferAttribute(posAttr, iC);

                    const nA = new THREE.Vector3().fromBufferAttribute(normAttr, iA);
                    const nB = new THREE.Vector3().fromBufferAttribute(normAttr, iB);
                    const nC = new THREE.Vector3().fromBufferAttribute(normAttr, iC);

                    // Random barycentric coordinates
                    let r1 = Math.random();
                    let r2 = Math.random();
                    if (r1 + r2 > 1) {
                        r1 = 1 - r1;
                        r2 = 1 - r2;
                    }
                    const r3 = 1 - r1 - r2;

                    v.set(0,0,0)
                     .addScaledVector(vA, r1)
                     .addScaledVector(vB, r2)
                     .addScaledVector(vC, r3);

                    n.set(0,0,0)
                     .addScaledVector(nA, r1)
                     .addScaledVector(nB, r2)
                     .addScaledVector(nC, r3)
                     .normalize();
                } else {
                    // Fallback if no index buffer
                    const idx = Math.floor(Math.random() * posAttr.count);
                    v.fromBufferAttribute(posAttr, idx);
                    n.fromBufferAttribute(normAttr, idx);
                    
                    // Add random spread to avoid clumping
                    const randomAxis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
                    const tangent = new THREE.Vector3().crossVectors(n, randomAxis).normalize();
                    v.add(tangent.multiplyScalar(0.3 * Math.random()));
                }

                v.addScaledVector(n, Math.random() * 0.02);
                dummy.position.copy(v);
                dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), n);
                
                const sX = (0.5 + Math.random() * 0.5) * scaleVar;
                const sY = (0.5 + Math.random() * 0.7) * scaleVar; 
                dummy.scale.set(sX, sY, sX);
                
                dummy.updateMatrix();
                instanced.setMatrixAt(i, dummy.matrix);
            }
            group.add(instanced);
        }
        return group;
    }

    buildAnatomy() {
        // --- 1. ABDOMEN (Ultra Dense: 150,000 hairs) ---
        const abGeo = new THREE.SphereGeometry(3.5, 32, 32);
        const p = abGeo.attributes.position;
        for(let i=0; i<p.count; i++) if(p.getZ(i) < 0) p.setZ(i, p.getZ(i) * 1.6);
        abGeo.scale(1, 0.8, 1); abGeo.computeVertexNormals();
        this.abdomen = this.createPart(abGeo, 150000, 0x110000, 0xcc4400, 1.2); 
        this.abdomen.position.set(0, 0, -3.5);
        this.root.add(this.abdomen);

        // --- 2. CARAPACE (50,000 hairs) ---
        const carGeo = new THREE.SphereGeometry(2.2, 32, 32); carGeo.scale(1.1, 0.4, 1.2); carGeo.computeVertexNormals();
        this.carapace = this.createPart(carGeo, 50000, 0x050505, 0xddaa77, 0.7); 
        this.carapace.position.set(0, 0, 1.5);
        this.root.add(this.carapace);

        // --- 3. FANGS ---
        const fangGeo = new THREE.ConeGeometry(0.25, 1.5, 8); fangGeo.translate(0, -0.75, 0);
        this.leftFang = this.createPart(fangGeo, 500, 0x000000, 0x550000, 0.5);
        this.leftFang.position.set(0.6, -0.2, 4.0); this.leftFang.rotation.x = -Math.PI/4;
        this.root.add(this.leftFang);
        
        this.rightFang = this.createPart(fangGeo, 500, 0x000000, 0x550000, 0.5);
        this.rightFang.position.set(-0.6, -0.2, 4.0); this.rightFang.rotation.x = -Math.PI/4;
        this.root.add(this.rightFang);

        // --- 4. LEGS (240,000 hairs total) ---
        this.legs = [];
        const angles = [Math.PI*0.15, Math.PI*0.35, Math.PI*0.65, Math.PI*0.85];

        for(let i=0; i<8; i++) {
            const side = i%2===0 ? 1 : -1;
            const pair = Math.floor(i/2);
            const angle = angles[pair] * side;

            const pivot = new THREE.Group();
            pivot.position.set(Math.sin(angle)*2.2, 0, 1.5+Math.cos(angle)*2.2);
            this.root.add(pivot);

            // Bone 1: Femur (Black)
            const femLen = 5.0; const femGeo = new THREE.CylinderGeometry(0.35, 0.25, femLen, 12); femGeo.translate(0, femLen/2, 0);
            const femur = this.createPart(femGeo, 10000, 0x000000, 0x111111, 0.8); pivot.add(femur);

            // Bone 2: Tibia (Neon Orange)
            const tibLen = 5.5; const tibGeo = new THREE.CylinderGeometry(0.25, 0.15, tibLen, 12); tibGeo.translate(0, tibLen/2, 0);
            const tibia = this.createPart(tibGeo, 15000, 0x330500, 0xff6600, 0.8);
            tibia.position.y = femLen; femur.add(tibia);

            // Bone 3: Tarsus (Black)
            const tarLen = 4.0; const tarGeo = new THREE.CylinderGeometry(0.15, 0.05, tarLen, 8); tarGeo.translate(0, tarLen/2, 0);
            const tarsus = this.createPart(tarGeo, 5000, 0x000000, 0x222222, 0.5);
            tarsus.position.y = tibLen; tibia.add(tarsus);

            const reach = 9.5 + (pair===0||pair===3 ? 2.5 : 0);
            const localRest = new THREE.Vector3(Math.sin(angle)*reach, -6.0, 1.5+Math.cos(angle)*reach);
            
            // Alternating tetrapod gait groups
            // Group 0: L1, R2, L3, R4 (indices 0, 3, 4, 7)
            // Group 1: R1, L2, R3, L4 (indices 1, 2, 5, 6)
            const gaitGroup = (i===0||i===3||i===4||i===7) ? 0 : 1;
            const phaseOffset = gaitGroup === 0 ? 0 : 0.5;

            this.legs.push({
                id: i, row: pair, side: side, pivot, femur, tibia, tarsus, femLen, tibLen, tarLen,
                localRest, 
                currentFoot: new THREE.Vector3(), 
                startFoot: new THREE.Vector3(), 
                targetFoot: new THREE.Vector3(),
                phase: phaseOffset,
                isSwing: false
            });
        }
        
        this.root.position.copy(this.pos);
        this.root.updateMatrixWorld(true);
        this.legs.forEach(leg => {
            leg.currentFoot.copy(leg.localRest).applyMatrix4(this.root.matrixWorld);
            leg.currentFoot.y = this.terrain.getHeightAt(leg.currentFoot.x, leg.currentFoot.z);
        });
    }

    update(dt: number, time: number, keys: any) {
        // --- 1. STATE MACHINE & CONTROLS ---
        let state = 'IDLE';
        let moveSpeed = 0;
        let rotSpeed = 0;
        let targetPitch = 0;

        if (keys.x) {
            state = 'DEFENSE';
            targetPitch = -0.7; // Rear up
        } else if (keys.z) {
            state = 'ATTACK';
            moveSpeed = 70;
            targetPitch = 0.2;
        } else {
            if(keys.w) moveSpeed = 35;
            if(keys.s) moveSpeed = -20;
            if(keys.a) rotSpeed = 2.5;
            if(keys.d) rotSpeed = -2.5;
            if(moveSpeed !== 0 || rotSpeed !== 0) state = 'WALKING';
        }

        this.metrics.state = state;
        this.metrics.speed = moveSpeed;

        // Apply Body Rotation & Velocity
        this.root.rotation.y += rotSpeed * dt;
        const forward = new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(0,1,0), this.root.rotation.y);
        this.velocity.lerp(forward.multiplyScalar(moveSpeed), 0.15);
        this.pos.add(this.velocity.clone().multiplyScalar(dt));

        // Terrain adaptation for body height
        const groundY = this.terrain.getHeightAt(this.pos.x, this.pos.z);
        
        // Calculate average foot height to adjust body
        let avgFootY = 0;
        let plantedFeet = 0;
        this.legs.forEach(leg => {
            if (!leg.isSwing) {
                avgFootY += leg.currentFoot.y;
                plantedFeet++;
            }
        });
        if (plantedFeet > 0) avgFootY /= plantedFeet;
        
        const targetBodyY = Math.max(groundY + 4.5, avgFootY + 4.5);
        this.pos.y += (targetBodyY - this.pos.y) * 0.1;

        // Apply Body Pitch
        this.bodyPitch += (targetPitch - this.bodyPitch) * 0.1;
        this.root.rotation.x = this.bodyPitch;

        // Bobbing Body
        const speedMag = this.velocity.length();
        this.pos.y += Math.sin(time * 15) * (speedMag * 0.01);
        this.root.position.copy(this.pos);
        this.root.updateMatrixWorld(true);

        // Fang Animation
        let fangRot = 0.1;
        if(state === 'ATTACK') fangRot = 0.6;
        if(state === 'DEFENSE') fangRot = 0.4;
        this.leftFang.rotation.z += (fangRot - this.leftFang.rotation.z) * 0.2;
        this.rightFang.rotation.z += (-fangRot - this.rightFang.rotation.z) * 0.2;

        // --- 2. ADVANCED GAIT CONTROLLER ---
        const cycleDuration = state === 'ATTACK' ? 0.2 : 0.6; // seconds per full cycle
        const phaseIncrement = (dt / cycleDuration) * (speedMag > 0.1 || Math.abs(rotSpeed) > 0.1 ? 1 : 0);
        
        this.metrics.gaitPhase = (this.metrics.gaitPhase + phaseIncrement) % 1.0;

        this.legs.forEach(leg => {
            if (state === 'DEFENSE' && (leg.row === 0 || leg.row === 1)) {
                // Defense override
                leg.isSwing = true;
                const airTarget = new THREE.Vector3(
                    leg.side * (leg.row === 0 ? 6 : 10), 
                    8 + (leg.row === 0 ? 4 : 0), 
                    (leg.row === 0 ? 8 : 4)
                ).applyMatrix4(this.root.matrixWorld);
                leg.currentFoot.lerp(airTarget, 0.1);
            } else {
                // Update phase
                leg.phase = (leg.phase + phaseIncrement) % 1.0;
                
                // Determine swing vs stance
                // Swing phase is from 0.0 to 0.5, Stance is 0.5 to 1.0
                const wasSwing = leg.isSwing;
                leg.isSwing = leg.phase < 0.5 && (speedMag > 0.1 || Math.abs(rotSpeed) > 0.1);

                const idealWorld = leg.localRest.clone().applyMatrix4(this.root.matrixWorld);
                const terrainY = this.terrain.getHeightAt(idealWorld.x, idealWorld.z);
                idealWorld.y = terrainY;

                if (leg.isSwing) {
                    if (!wasSwing) {
                        // Just started swinging
                        leg.startFoot.copy(leg.currentFoot);
                        // Predict future position based on velocity
                        leg.targetFoot.copy(idealWorld).add(this.velocity.clone().multiplyScalar(cycleDuration * 0.5));
                        leg.targetFoot.y = this.terrain.getHeightAt(leg.targetFoot.x, leg.targetFoot.z);
                    }
                    
                    // Interpolate swing
                    // Normalize phase to 0-1 for the swing portion
                    const swingProgress = leg.phase / 0.5;
                    leg.currentFoot.lerpVectors(leg.startFoot, leg.targetFoot, swingProgress);
                    
                    // Parabolic arc
                    const stepHeight = state === 'ATTACK' ? 2.5 : 4.0;
                    leg.currentFoot.y += Math.sin(swingProgress * Math.PI) * stepHeight;
                } else {
                    if (wasSwing) {
                        // Just landed
                        leg.currentFoot.y = this.terrain.getHeightAt(leg.currentFoot.x, leg.currentFoot.z);
                    }
                    // Stance phase: foot stays planted in world space
                    // But if it gets too far from ideal (e.g. pushed), force a step
                    const d = leg.currentFoot.distanceTo(idealWorld);
                    if (d > 8.0 && speedMag < 0.1 && Math.abs(rotSpeed) < 0.1) {
                        // Force adjustment step even when standing still
                        leg.phase = 0; // Trigger swing
                    }
                }
            }

            // --- 3. INVERSE KINEMATICS (IK) ---
            const pivotWorld = new THREE.Vector3();
            leg.pivot.getWorldPosition(pivotWorld);
            
            const toFoot = new THREE.Vector3().subVectors(leg.currentFoot, pivotWorld);
            const dist = Math.max(0.001, toFoot.length()); 
            const lowerLegLen = leg.tibLen + leg.tarLen * 0.5; 
            const maxReach = leg.femLen + lowerLegLen - 0.1;

            if(dist > maxReach) {
                toFoot.normalize().multiplyScalar(maxReach);
                leg.currentFoot.copy(pivotWorld).add(toFoot);
            }

            leg.pivot.lookAt(leg.currentFoot);
            leg.pivot.rotateX(Math.PI/2);

            const a = leg.femLen; const b = lowerLegLen; const c = Math.max(0.001, toFoot.length());
            const ang1 = Math.acos(Math.max(-1, Math.min(1, (a*a + c*c - b*b)/(2*a*c))));
            const ang2 = Math.acos(Math.max(-1, Math.min(1, (a*a + b*b - c*c)/(2*a*b))));

            leg.femur.rotation.x = -ang1;
            leg.tibia.rotation.x = Math.PI - ang2;
            leg.tarsus.rotation.x = (state === 'DEFENSE' && leg.row <= 1) ? Math.PI*0.4 : Math.PI*0.1; 
        });

        // --- 4. PHYSICS UNIFORMS (Inertial Drag) ---
        for(let mat of this.furMaterials) {
            mat.uniforms.time.value = time;
            const localVel = this.velocity.clone().applyQuaternion(this.root.quaternion.clone().invert());
            mat.uniforms.bodyVelocity.value.lerp(localVel, 0.1);
        }
    }
}
