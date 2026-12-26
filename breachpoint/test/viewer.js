// test page: just the map, with a camera you can place from the test script
import * as THREE from 'three';
import {makeTextures} from '../src/textures.js';
import {buildWorld,buildSky,U,SUN} from '../src/world.js';
import {OLD_DISTRICT} from '../src/shared/map.js';
import {Post} from '../src/post.js';
(async()=>{const cv=document.querySelector('canvas'),r=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});r.setSize(1280,720,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,16/9,.05,1400),T=await makeTextures(true,8,async()=>{});const t0=performance.now();const W=buildWorld(scene,T,OLD_DISTRICT,true),E=buildSky(scene,r,T,true);E.setShadow(4096,60);
 let tris=0;for(const m of W.meshes)tris+=m.geometry.attributes.position.count/3;console.log('world built in',(performance.now()-t0)|0,'ms; triangles',tris|0,'meshes',W.meshes.length);
 const post=new Post(r);post.size(1280,720);post.setMSAA(true);const v=new THREE.Vector3();
 window.shot=(x,y,z,tx,ty,tz,fov=72)=>{cam.fov=fov;cam.updateProjectionMatrix();cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);cam.updateMatrixWorld();E.follow(x,z);U.uTime.value=3;v.copy(cam.position).addScaledVector(SUN,500).project(cam);const inFront=v.z<1;post.render(scene,cam,{x:v.x,y:v.y,z:inFront?1:-1});return 1};window.ready=1})();
