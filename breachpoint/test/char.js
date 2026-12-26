// test page: operators in a plain studio. window.sheet(kind, mode) draws a strip of frames of one movement.
import * as THREE from 'three';
import {makeTextures} from '../src/textures.js';
import {buildSky,U} from '../src/world.js';
import {Soldier} from '../src/soldier.js';
import {weaponModel,gunMat} from '../src/arms.js';
import {OPS,OUTFITS,FINISHES} from '../src/shared/catalog.js';
(async()=>{const cv=document.querySelector('canvas'),W=1600,H=900,r=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.1;r.autoClear=false;
 const scene=new THREE.Scene(),T=await makeTextures(false,4,async()=>{});U.uNoise.value=T.noise;const E=buildSky(scene,r,T,false);E.setShadow(2048,8);scene.fog=null;E.follow(0,0);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x8a8780,roughness:.95}));fl.receiveShadow=true;scene.add(fl);
 const cam=new THREE.PerspectiveCamera(30,1,.05,200);let sol=null;
 const make=id=>{sol?.dispose();const op=OPS.find(o=>o.id==id)||OPS[0];sol=new Soldier(scene,op.kind,OUTFITS[0].f(op.pal),id+'std','','#fff',T.blob);sol.tag.visible=false;sol.mesh.castShadow=true;const g=weaponModel('ar',k=>gunMat(k,FINISHES[0]));sol.hold(g,false);return sol};
 // mode: walk | run | strafe | idle | aim | crouch | turn | die | face
 window.sheet=(id,mode,view='side',n=8,TY=0,DD=0,FV=0)=>{make(id);r.setScissorTest(false);r.setViewport(0,0,W,H);r.setClearColor(0x30343a);r.clear();const cols=n,tw=W/cols,th=H;let x=0,z=0,yaw=0,t=0;const sp=mode=='run'?5.6:mode=='walk'||mode=='crouch'?(mode=='crouch'?2.2:3.2):mode=='strafe'?3:0,step=1/60;
  const q={x:0,z:0,h:0,yaw:0,pitch:0,crouch:mode=='crouch',sprint:mode=='run',aim:mode=='aim'||mode=='strafe',kick:0,reload:0,sw:0,fl:0,fs:1,dead:null,hidden:false,tag:false};
  const adv=k=>{for(let i=0;i<k;i++){t+=step;if(mode=='strafe')x+=sp*step;else z-=sp*step;if(mode=='turn')yaw+=1.6*step;if(mode=='die'&&t>.5){q.dead=q.dead||{t:0,back:false,tw:.3,dx:0,dz:1,push:.35,spin:.2,hz:.2,arm:[.4,.8,.2,.9],el:[-.8,-.5]};q.dead.t+=step}q.x=x;q.z=z;q.yaw=yaw;sol.update(step,q,null)}};
  if(mode!='rest')adv(90);else{sol.root.position.set(0,0,0);sol.root.visible=true;sol.wg.visible=false}const per=mode=='run'?Math.round(60*2.35/5.6*2/n):mode=='die'?10:mode=='idle'||mode=='aim'||mode=='face'?30:Math.round(60*1.6/sp*2/n);
  for(let c=0;c<cols;c++){if(mode!='rest')adv(per);scene.updateMatrixWorld(true);E.follow(x,z);r.shadowMap.needsUpdate=true;const face=mode=='face',ty=TY||(face?1.67:.95),d=DD||(face?1.5:7.2),ang=mode=='rest'?c*Math.PI*2/cols:view=='side'?Math.PI/2:view=='front'?0:view=='back'?Math.PI:.6+(face?c*.5-1:0);
   cam.fov=FV||(face?16:26);cam.aspect=tw/th;cam.updateProjectionMatrix();cam.position.set(x+Math.sin(yaw+ang)*d,ty+(face||TY?.02:.25),z-Math.cos(yaw+ang)*d);cam.lookAt(x,ty,z);cam.updateMatrixWorld();
   r.setViewport(c*tw,0,tw,th);r.setScissor(c*tw,0,tw,th);r.setScissorTest(true);r.clearDepth();r.render(scene,cam)}return 1};window.ready=1})();
