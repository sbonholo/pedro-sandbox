// The road looks like it curves and rolls over hills, but the game world is a straight line.
// Every material moves its points sideways and up or down by how far they are from the camera.
import * as THREE from 'three';

export const bend = {value: new THREE.Vector2(0, 0)};

export function bendMat(m) {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n{ float bz = mvPosition.z * mvPosition.z; mvPosition.x += uBend.x * bz; mvPosition.y += uBend.y * bz; gl_Position = projectionMatrix * mvPosition; }');
  };
  m.customProgramCacheKey = () => 'bend';
  return m;
}
