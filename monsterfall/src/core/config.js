// World facts and tuning numbers shared by several modules.
import * as THREE from '../three.js';

export const VERSION = '0.2.0';

// Kael walks north (+Z). The moon hangs ahead and to the right, so everything is rim-lit from behind.
export const MOON_DIR = new THREE.Vector3(-0.62, 0.52, 0.58).normalize();
// The red beam rises from the keep of the ancient fortress at the far end of the avenue.
export const BEAM_POS = new THREE.Vector3(0, 0, 560);
export const FOG_COLOR = new THREE.Color(0.024, 0.030, 0.066);
export const FOG_DENSITY = 0.0100;

// Mission 1 geography (metres along the avenue).
export const Z = {
  start: 0, avenue: 70, plaza: 150, portal: 245, bridge: 320, arena: 400, gate: 452, hall: 478,
};
export const ARENA = { x: 0, y: 6, z: 400, r: 33 };

export const PLAYER = {
  walk: 2.4, run: 5.6, sprint: 8.8, radius: 0.42, height: 1.9,
  // metres per second, each second: getting up to speed, stopping, changing direction in the air, easing up into a sprint
  accel: 36, brake: 50, air: 15, sprintAccel: 9,
  // falling is faster than rising, which makes a jump feel crisp; letting go of Jump early gives a short hop
  jump: 8.6, gravity: 24, fall: 1.45,
  dodgeDist: 5.2, dodgeTime: 0.46, dodgeIFrames: 0.34, dodgeCooldown: 0.18, slideTime: 0.7, slideSpeed: 10.5,
  hp: 120, energy: 100, energyRegen: 6.5,
};

export const COLORS = {
  energy: new THREE.Color(0.16, 0.56, 1.0), energyHot: new THREE.Color(0.55, 0.85, 1.0),
  ultimate: new THREE.Color(1.0, 0.82, 0.42), molten: new THREE.Color(1.0, 0.38, 0.06),
  portal: new THREE.Color(1.0, 0.08, 0.16), shadow: new THREE.Color(0.55, 0.25, 1.0), reaper: new THREE.Color(0.25, 1.0, 0.45),
};
