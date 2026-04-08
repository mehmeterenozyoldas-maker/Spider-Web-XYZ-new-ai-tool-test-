export const furVertexShader = `
uniform float time;
uniform vec3 bodyVelocity; 

varying vec2 vUv;
varying float vHeight;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vTangent;
varying float vNoise;

float rand(vec2 co){ return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453); }

void main() {
    vUv = uv;
    vNormal = normalMatrix * normal;
    vHeight = position.y / 0.6; // Assuming cone height is 0.6
    vTangent = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));

    vec4 localPos = vec4(position, 1.0);
    vec4 rootWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vNoise = rand(rootWorld.xz);

    // INERTIAL DRAG (Blows back when walking)
    vec3 drag = -bodyVelocity * 0.08; 
    
    // AMBIENT WIND
    float windX = sin(time * 3.0 + rootWorld.x * 0.5) * 0.02;
    float windZ = cos(time * 2.5 + rootWorld.z * 0.5) * 0.02;

    // Bend factor (Tips bend, roots stay planted)
    float bendFactor = vHeight * vHeight;
    localPos.x += (windX + drag.x) * bendFactor;
    localPos.z += (windZ + drag.z) * bendFactor;
    localPos.y += drag.y * bendFactor; 

    vec4 worldPosition = instanceMatrix * localPos;
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * worldPosition;
}
`;

export const furFragmentShader = `
uniform vec3 colorBase;
uniform vec3 colorTip;
uniform vec3 lightPos;

varying float vHeight;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vTangent;
varying float vNoise;

void main() {
    // Subtle genetic color variation per hair
    float noiseVal = smoothstep(0.2, 0.8, vNoise);
    vec3 variedBase = mix(colorBase, colorBase * 0.6, noiseVal * 0.5);
    vec3 variedTip = mix(colorTip, colorTip * 1.5, noiseVal * 0.5);
    
    // Smooth gradient from root to tip
    float h = smoothstep(0.0, 1.0, vHeight);
    vec3 color = mix(variedBase, variedTip, h);

    // SILKY ANISOTROPIC LIGHTING (Kajiya-Kay approximation)
    vec3 L = normalize(lightPos - vWorldPos); 
    vec3 V = normalize(cameraPosition - vWorldPos); 
    vec3 T = normalize(vTangent); 

    float dotTL = dot(T, L);
    float diffuse = max(0.0, sqrt(1.0 - dotTL * dotTL));
    
    vec3 H = normalize(L + V);
    float dotTH = dot(T, H);
    float sinTH = sqrt(1.0 - dotTH * dotTH);
    float dirAtten = smoothstep(-0.2, 0.2, dotTL); 
    
    float specular = dirAtten * pow(max(0.0, sinTH), 18.0); 

    // Soft Subsurface Scattering (SSS)
    // Light passing through the fur towards the camera
    float backScatter = pow(max(0.0, dot(V, -L) + 0.4), 2.5) * 0.5;
    vec3 sssColor = variedBase * backScatter * vec3(1.2, 0.6, 0.3); // Warm reddish scatter

    float rim = smoothstep(0.3, 1.0, 1.0 - max(dot(V, normalize(vNormal)), 0.0));

    vec3 ambient = color * 0.3;
    vec3 diffColor = color * diffuse * 1.5;
    vec3 specColor = vec3(1.0, 0.9, 0.8) * specular * 1.2; 
    vec3 rimColor = vec3(0.5, 0.7, 1.0) * rim * 0.4; 

    // Thick root illusion
    float rootOcclusion = smoothstep(0.0, 0.3, vHeight); 
    
    gl_FragColor = vec4(ambient + ((diffColor + specColor + rimColor + sssColor) * rootOcclusion), 1.0);
}
`;
