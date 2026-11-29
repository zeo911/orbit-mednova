import * as THREE from 'three';

/**
 * See-through "hologram" skin: bright at the silhouette, clear in the middle,
 * so the structures underneath stay visible. Used by both the built-in and GLB models.
 * `uOpacity` and `uHi` are driven by rig.ts (layer opacity / highlight).
 */
export function makeSkinMaterial(scan = true) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x55c6ff) },
      uTint: { value: new THREE.Color(0xa8e0ff) },
      uOpacity: { value: 1 },
      uHi: { value: 0 },
      uScan: { value: scan ? 1 : 0 },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz);
      vY = (modelMatrix * vec4(position,1.0)).y;
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uTint; uniform float uOpacity; uniform float uHi; uniform float uScan;
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
      float scan = 0.5 + 0.5*sin(vY*60.0);
      vec3 c = mix(uTint, uColor, f);
      float a = (0.06 + 0.95*f + 0.06*scan*f*uScan + 0.15*uHi) * uOpacity;
      gl_FragColor = vec4(c * (1.0 + 0.6*f) + uHi*0.2, min(a, 1.0)); }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
