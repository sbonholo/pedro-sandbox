// The weapons, modelled piece by piece: a fighting knife, a six-shot revolver (fluted cylinder that turns, wooden grip),
// an SMG, an assault rifle (rails, red dot sight, curved magazine, stock), a pump shotgun (wooden stock, sliding pump),
// a pistol (slide that jumps back), a marksman rifle and a sniper rifle (scopes, bolt), a machine gun (ammunition box, bipod)
// and a rocket launcher (the rocket sits in the front of the tube).
// Every weapon lies along +x. Sizes in metres. userData: grip = right hand, fore = left hand, muzzle, sight = the
// point you look through when aiming, eject = where empty cases fly out, mag / pump = the part that moves.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {lit,U} from './level.js';
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// Finishes you can buy with coins. c = blade colour, g = gun metal colour.
export const FIN=[{n:'Steel',c:[.66,.68,.72],g:[.1,.105,.12],cost:0},{n:'Gold',c:[1,.76,.28],g:[.9,.64,.2],cost:40},{n:'Crimson',c:[.9,.1,.12],g:[.5,.05,.07],cost:80},{n:'Midnight',c:[.22,.38,1],g:[.07,.12,.36],cost:120},{n:'Chroma',c:[1,1,1],g:[.8,.8,.8],cost:200,chroma:1}];
// what each part is made of: 1 blade, 2 gun metal, 3 wood, 4 brass, 5 black, 6 leather, 7 bright steel, 8 skin, 9 sleeve, 10 polymer, 11 the red dot
const BASE={3:[.36,.18,.085],4:[.95,.68,.28],5:[.012,.012,.014],6:[.21,.115,.06],7:[.72,.74,.77],10:[.05,.052,.056]},METAL={1:1,2:1,4:1,7:1};
const colorOf=(k,fin,col)=>col||(k==1?fin.c:k==2?fin.g:BASE[k]);
const cache={},dot=new THREE.MeshBasicMaterial({color:new THREE.Color(7,.35,.2)});
// The weapon in your own hand. It mirrors a made-up studio around it, so the metal looks polished. light = {value}: how bright it is where you stand.
export function viewMat(k,fin,light,col){if(k==11)return dot;const key='v'+k+fin.n+(col||'');if(cache[key])return cache[key];const rough=k==1?.1:k==2?.3:.2,ch=fin.chroma&&k<3;
 return cache[key]=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(...colorOf(k,fin,col))},l:light,uNoise:U.uNoise,uTime:U.uTime},
 vertexShader:'varying vec3 n,p,vO;void main(){vO=position;n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);p=v.xyz;gl_Position=projectionMatrix*v;}',
 fragmentShader:`uniform vec3 c;uniform float l,uTime;uniform sampler2D uNoise;varying vec3 n,p,vO;
 vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
 void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;vec3 v=normalize(-p),r=reflect(-v,m),base=c;float d=max(dot(m,normalize(vec3(-.35,.8,.45))),0.),e=max(dot(m,v),0.),sp=max(dot(m,normalize(v+normalize(vec3(-.3,.9,.2)))),0.);
  float fine=texture2D(uNoise,vO.xy*9.+vO.z*5.).b,br=texture2D(uNoise,vec2(vO.x*.7+vO.z*.3,vO.y*55.+vO.z*41.)).g;vec3 col;
  ${ch?`base=mix(vec3(1.),hue(uTime*.16+vO.x*2.6+vO.y*5.),.86)*${k==2?'.6':'1.'};`:''}
  ${METAL[k]?`float sky=.55*smoothstep(-.12,.2,r.y)+.45*smoothstep(.1,.9,r.y),strip=pow(max(0.,sin(r.x*7.+r.y*2.+1.)),10.)+.6*pow(max(0.,sin(r.z*5.-r.y*3.)),14.);
  vec3 env=(mix(vec3(.035,.038,.045),vec3(.8,.83,.88),sky)+strip*${(1-rough*2).toFixed(2)})*(.8+.4*br);
  col=base*env*(.5+.8*l)+base*d*.3*l+vec3(1.)*pow(sp,${(lerp(170,40,rough*3)).toFixed(0)}.)*l*.9+base*pow(1.-e,4.)*.3*l;`
  :k==3?`float g=texture2D(uNoise,vec2(vO.x*1.3+vO.z,vO.y*13.+vO.z*9.)).g,cut=step(.5,fract((vO.x+vO.y)*150.))*step(.5,fract((vO.x-vO.y)*150.))*smoothstep(-.012,-.02,vO.y)*smoothstep(-.064,-.056,vO.y);
  vec3 w=base*(.45+1.1*g)*(1.-.4*cut);col=w*(.32+d*1.3)*l+vec3(.9)*pow(sp,45.)*l*.4*(1.-cut)+w*pow(1.-e,3.)*.3*l;`
  :`col=base*(.75+.5*fine)*(.3+d*.95)*l+base*pow(1.-e,3.)*l*.25${k==5||k==10?'+vec3(.55)*pow(sp,26.)*l*.3+vec3(.12,.13,.15)*pow(1.-e,2.)*l*.35':''};`}
  gl_FragColor=vec4(col,1.);}`})}
// The same weapon lying in the world or in somebody else's hand: lit by the room lamps.
export function worldMat(k,fin){if(k==11)return dot;const key='w'+k+fin.n;if(cache[key])return cache[key];const c=fin.chroma&&k<3?(k==1?[.95,.6,1]:[.45,.3,.6]):colorOf(k,fin);
 return cache[key]=lit(new THREE.MeshStandardMaterial({color:new THREE.Color(...c),roughness:METAL[k]?(k==2?.38:.24):.7,metalness:METAL[k]?.75:0,side:THREE.DoubleSide}),{grime:0,ao:0})}

/* ---------- shapes ---------- */
// two skins (facing +z and -z) stretched over a grid. f(u,v,side) gives the point.
function skin(nx,ny,f){const pos=[],idx=[];for(const s of[1,-1]){const o=pos.length/3;for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)pos.push(...f(i/nx,j/ny,s));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=o+i*(ny+1)+j,b=a+ny+1;s>0?idx.push(a,b,a+1,b,b+1,a+1):idx.push(a,a+1,b,b,a+1,b+1)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
// a tube along x (from x0 to x1). r(u,angle) -> [radius in y, radius in z]
function tube(x0,x1,nx,na,r){const g=new THREE.CylinderGeometry(1,1,1,na,nx,true).rotateZ(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,a=Math.atan2(p.getZ(i),p.getY(i)),q=r(u,a);p.setXYZ(i,lerp(x0,x1,u),Math.cos(a)*q[0],Math.sin(a)*q[1])}g.computeVertexNormals();return g}
const rod=(r,len,n=16)=>new THREE.CylinderGeometry(r,r,len,n).rotateZ(-Math.PI/2); // a round bar along x

// t: which weapon. mk(k) gives the material for part kind k.
export function weaponModel(t,mk){const g=new THREE.Group(),V=(x,y,z)=>new THREE.Vector3(x,y,z),add=(geo,k,x=0,y=0,z=0,par=g)=>{const m=new THREE.Mesh(geo,mk(k));m.position.set(x,y,z);par.add(m);return m},box=(w,h,d,k,x,y,z,par)=>add(Math.min(w,h,d)>=.006?new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.22):new THREE.BoxGeometry(w,h,d),k,x,y,z,par);
 // a small red dot sight on a rail
 const optic=(x,y)=>{box(.05,.012,.03,5,x,y);box(.03,.004,.032,5,x,y+.008);for(const s of[-1,1])box(.005,.03,.004,5,x+.015,y+.021,s*.014);box(.005,.004,.032,5,x+.015,y+.038);add(new THREE.SphereGeometry(.0022,8,6),11,x+.015,y+.022);g.userData.sight=V(x+.015,y+.022,0)};
 if(t=='ar'){const BY=.058; // receiver (lower and upper), ejection port, charging handle, top rail
  box(.16,.04,.032,10,.05,.02);box(.18,.045,.034,2,.05,.0625);box(.045,.014,.002,5,.06,.062,.0175);box(.02,.008,.03,5,-.045,.078);box(.17,.006,.02,5,.05,.088);for(let i=0;i<12;i++)box(.005,.004,.021,2,-.027+i*.014,.092);
  // handguard with slots and its own rail, barrel, gas block, muzzle brake
  add(rod(.025,.2,8),10,.245,BY);box(.2,.006,.02,5,.245,.086);for(let i=0;i<13;i++)box(.005,.004,.021,2,.155+i*.015,.09);for(const x of[.185,.245,.305])for(const s of[-1,1])box(.034,.009,.002,5,x,BY,s*.0236);
  add(rod(.0085,.17,14),2,.43,BY);box(.024,.03,.022,2,.375,BY+.006);add(rod(.0118,.045,12),5,.5,BY);add(new THREE.CircleGeometry(.005,12).rotateY(Math.PI/2),5,.5228,BY);optic(.03,.094);
  // grip, trigger and guard, magazine, stock, front grip
  box(.03,.088,.026,10,-.012,-.042).rotation.z=.3;box(.052,.004,.012,2,.046,-.03);box(.004,.03,.012,2,.071,-.015);box(.004,.02,.006,7,.04,-.012).rotation.z=-.25;
  const mg=new THREE.Group();g.add(mg);box(.048,.13,.022,2,.088,-.062,0,mg).rotation.z=-.13;box(.05,.01,.024,5,.096,-.127,0,mg).rotation.z=-.13;
  add(rod(.0125,.17,12),5,-.125,BY);box(.11,.05,.03,10,-.2,.05);box(.02,.1,.034,5,-.262,.03);box(.1,.012,.02,10,-.2,.008).rotation.z=.16;add(new THREE.CylinderGeometry(.013,.011,.07,10),10,.25,-.005);
  Object.assign(g.userData,{grip:V(-.014,-.045,0),fore:V(.25,0,0),muzzle:V(.525,BY,0),mag:mg,eject:V(.06,.065,.03)})}
 if(t=='smg'){const BY=.045;box(.24,.06,.036,2,.07,.04);box(.2,.006,.02,5,.07,.073);for(let i=0;i<13;i++)box(.005,.004,.021,2,-.02+i*.015,.077);box(.04,.014,.002,5,.08,.05,.0185);
  add(rod(.019,.09,10),10,.235,BY);add(rod(.008,.03,12),7,.295,BY);add(new THREE.CircleGeometry(.0045,10).rotateY(Math.PI/2),5,.3103,BY);optic(.03,.079);
  box(.03,.082,.026,10,-.012,-.04).rotation.z=.26;box(.05,.004,.012,2,.04,-.022);box(.004,.024,.012,2,.064,-.01);box(.004,.018,.006,7,.035,-.006).rotation.z=-.25;
  const mg=new THREE.Group();g.add(mg);box(.03,.15,.02,2,.1,-.066,0,mg).rotation.z=-.06;box(.032,.01,.022,5,.104,-.142,0,mg).rotation.z=-.06;
  for(const s of[-1,1])add(rod(.005,.15,8),5,-.125,.058,s*.014);box(.012,.09,.034,5,-.205,.03);box(.022,.05,.024,10,.19,-.012);
  Object.assign(g.userData,{grip:V(-.014,-.04,0),fore:V(.19,-.005,0),muzzle:V(.31,BY,0),mag:mg,eject:V(.08,.05,.03)})}
 if(t=='shotgun'){const BY=.055;add(rod(.0105,.52,14),2,.34,BY);add(rod(.0115,.4,14),2,.3,.028);box(.012,.05,.028,2,.48,.042);add(new THREE.CircleGeometry(.0085,12).rotateY(Math.PI/2),5,.6003,BY);add(new THREE.SphereGeometry(.003,8,6),4,.59,BY+.013);
  box(.2,.064,.036,2,0,.036);box(.06,.016,.002,5,.02,.05,.0185);box(.19,.005,.012,5,0,.0705);
  const pm=new THREE.Group();g.add(pm);add(tube(.25,.39,20,16,u=>{const r=.021*(1+.05*Math.sin(u*Math.PI*14));return[r,r]}),3,0,.028,0,pm);                         // the pump slides on the tube
  const st=new THREE.Shape();[[-.1,.062],[-.1,0],[-.2,-.012],[-.37,-.052],[-.38,.04],[-.2,.05]].forEach((p,i)=>i?st.lineTo(p[0],p[1]):st.moveTo(p[0],p[1]));st.closePath();add(new THREE.ExtrudeGeometry(st,{depth:.022,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:3}).translate(0,0,-.011),3);box(.012,.1,.034,5,-.386,-.004);
  box(.06,.004,.012,2,-.04,-.012);box(.004,.016,.012,2,-.012,-.004);box(.004,.016,.006,7,-.045,0).rotation.z=-.25;
  Object.assign(g.userData,{grip:V(-.14,.012,0),fore:V(.32,.02,0),muzzle:V(.6,BY,0),pump:pm,sight:V(-.05,BY+.022,0),eject:V(.02,.05,.03)})}
 if(t=='knife'){const L=.178,yt=-.004,sp=u=>u<.62?.0145:.0145-(.0145-yt)*Math.pow((u-.62)/.38,1.7),ed=u=>u<.5?-.0165:-.0165+(.0165+yt)*Math.pow((u-.5)/.5,2.6);
  // the blade: flat near the back, ground down to the edge, a groove along it, the back dropping to the point
  add(skin(96,16,(u,v,s)=>{const h=.00215*(1-.45*u)*(1-ss(.9,1,u)),pr=(v<.42?v/.42:1)-(u>.06&&u<.6?.32*Math.exp(-(((v-.78)/.07)**2))*ss(.06,.12,u)*ss(.6,.5,u):0);return[.014+u*L,lerp(ed(u),sp(u),v),v==0||v==1?0:s*h*pr]}),1);
  add(new THREE.BoxGeometry(.016,.031,.0043),1,.012,-.001);
  add(new THREE.CapsuleGeometry(.0058,.044,4,12).scale(1.15,1,1.5),4,.004,-.002);                                                    // guard
  add(tube(-.108,-.001,48,22,(u,a)=>{const k=(1+.13*Math.sin(u*Math.PI)-.05*Math.sin(u*Math.PI*2))*(1+.035*Math.sin(u*Math.PI*22));return[.0128*k,.0098*k]}),6); // stacked leather rings
  for(const x of[-.004,-.105])add(rod(.0132,.003,22).scale(1,1,.78),4,x);
  add(new THREE.SphereGeometry(.013,18,12).scale(.8,1.15,.85),7,-.115);add(new THREE.TorusGeometry(.0045,.0012,6,14),7,-.127,-.002);     // pommel and lanyard ring
  g.userData.grip=new THREE.Vector3(-.055,0,0);g.userData.tip=new THREE.Vector3(.19,0,0)}
 if(t=='revolver'){const AX=.058,BY=AX+.0115,R=.0188; // height of the cylinder's axle, height of the bore, cylinder radius
  // frame, with the window the cylinder sits in
  const fs=new THREE.Shape(),hole=new THREE.Path();[[.074,.083],[.074,.034],[.02,.034],[.012,.022],[-.004,.012],[-.02,.03],[-.016,.056],[-.004,.07],[.006,.083]].forEach((p,i)=>i?fs.lineTo(p[0],p[1]):fs.moveTo(p[0],p[1]));fs.closePath();
  [[.0265,.0385],[.0695,.0385],[.0695,.0775],[.0265,.0775]].forEach((p,i)=>i?hole.lineTo(p[0],p[1]):hole.moveTo(p[0],p[1]));hole.closePath();fs.holes.push(hole);
  add(new THREE.ExtrudeGeometry(fs,{depth:.014,bevelEnabled:true,bevelThickness:.0015,bevelSize:.0015,bevelSegments:2}).translate(0,0,-.007),2);
  // barrel: tube, rib on top with the sights, lug underneath holding the ejector rod
  add(rod(.0086,.13,24),2,.139,BY);add(new THREE.CircleGeometry(.0046,16).rotateY(Math.PI/2),5,.2043,BY);add(new THREE.TorusGeometry(.0068,.0018,6,20).rotateY(Math.PI/2),7,.2035,BY);
  add(new THREE.BoxGeometry(.128,.0045,.0075),2,.138,BY+.0098);for(let i=0;i<9;i++)add(new THREE.BoxGeometry(.0018,.0012,.0076),5,.092+i*.0105,BY+.0124);
  add(new THREE.BoxGeometry(.02,.0085,.0028),2,.19,BY+.0155).rotation.z=-.12;add(new THREE.BoxGeometry(.004,.005,.003),4,.1815,BY+.0172);add(new THREE.BoxGeometry(.01,.005,.012),2,.012,.0855);add(new THREE.BoxGeometry(.0102,.0035,.004),5,.012,.0868);
  add(rod(.0062,.11,16),2,.129,BY-.0158);add(new THREE.BoxGeometry(.11,.012,.0062),2,.129,BY-.008);add(rod(.0034,.012,10),7,.19,BY-.0158);
  // cylinder: six flutes on the outside, six chambers in front, six brass cartridge rims behind
  const cy=new THREE.Group();cy.position.set(.048,AX,0);g.add(cy);
  add(tube(-.0205,.0205,26,72,(u,a)=>{const r=R*(1-.17*Math.pow(Math.abs(Math.sin(3*a)),10)*ss(.3,.48,u)*ss(1.02,.9,u));return[r,r]}),2,0,0,0,cy);
  add(new THREE.CircleGeometry(R,44).rotateY(Math.PI/2),2,.0205,0,0,cy);add(new THREE.CircleGeometry(R,44).rotateY(-Math.PI/2),2,-.0205,0,0,cy);add(rod(.0036,.047,10),7,0,0,0,cy);
  for(let i=0;i<6;i++){const a=i*Math.PI/3,y=.0115*Math.cos(a),z=.0115*Math.sin(a);add(new THREE.CircleGeometry(.0049,14).rotateY(Math.PI/2),5,.0208,y,z,cy);add(new THREE.CircleGeometry(.0054,14).rotateY(-Math.PI/2),4,-.0208,y,z,cy);add(new THREE.CircleGeometry(.0016,8).rotateY(-Math.PI/2),7,-.021,y,z,cy)}
  // hammer, trigger, trigger guard
  add(new THREE.BoxGeometry(.007,.022,.0065),7,-.0055,.079).rotation.z=.45;add(new THREE.BoxGeometry(.013,.0045,.009),7,-.017,.0885).rotation.z=.25;
  add(new THREE.BoxGeometry(.0042,.019,.005),7,.03,.022).rotation.z=-.3;add(new THREE.TorusGeometry(.0175,.0023,8,24,Math.PI*1.12).rotateZ(Math.PI*.96),2,.031,.031);
  // grip
  const gs=new THREE.Shape();gs.moveTo(.013,.02);gs.lineTo(-.002,-.05);gs.quadraticCurveTo(-.01,-.076,-.036,-.07);gs.quadraticCurveTo(-.054,-.066,-.047,-.04);gs.quadraticCurveTo(-.03,.004,-.021,.036);gs.lineTo(-.004,.022);gs.closePath();
  add(new THREE.ExtrudeGeometry(gs,{depth:.019,bevelEnabled:true,bevelThickness:.004,bevelSize:.0035,bevelSegments:4,curveSegments:18}).translate(0,0,-.0095),3);
  add(new THREE.CylinderGeometry(.0048,.0048,.0285,16).rotateX(Math.PI/2),4,-.021,-.012);add(new THREE.CylinderGeometry(.0026,.0026,.0282,8).rotateX(Math.PI/2),7,-.031,-.042);
  g.userData.grip=new THREE.Vector3(-.022,-.02,0);g.userData.muzzle=new THREE.Vector3(.212,BY,0);g.userData.cyl=cy;g.userData.sight=V(.012,.0895,0)}
 // a telescopic sight: tube, a bell at each end, two turrets, two rings holding it to the gun
 const scope=(x,y,len,r)=>{add(rod(r,len,18),5,x,y);add(rod(r*1.42,len*.22,18),5,x+len*.56,y);add(rod(r*1.25,len*.2,18),5,x-len*.55,y);add(new THREE.CylinderGeometry(r*.55,r*.55,r*1.2,12),5,x,y+r*1.3);add(new THREE.CylinderGeometry(r*.55,r*.55,r*1.2,12).rotateX(Math.PI/2),5,x,y,r*1.3);
  for(const s of[-1,1])box(.014,r*2.1+.012,r*2+.008,2,x+s*len*.26,y-.006);add(new THREE.CircleGeometry(r*1.3,18).rotateY(Math.PI/2),7,x+len*.672,y);add(new THREE.CircleGeometry(r*1.1,18).rotateY(-Math.PI/2),5,x-len*.652,y);g.userData.sight=V(x-len*.66,y,0)};
 if(t=='pistol'){const BY=.064,sl=new THREE.Group();g.add(sl);  // slide (it jumps back when you fire), barrel, frame with a rail, grip, magazine
  box(.186,.026,.026,2,.066,BY,0,sl);for(let i=0;i<6;i++)box(.003,.02,.0265,5,-.012+i*.007,BY,0,sl);box(.034,.012,.002,5,.075,BY+.004,.0135,sl);box(.006,.007,.014,5,-.02,BY+.016,0,sl);box(.004,.006,.004,5,.15,BY+.016,0,sl);
  add(rod(.0058,.012,14),7,.162,BY-.001);add(new THREE.CircleGeometry(.0038,12).rotateY(Math.PI/2),5,.1685,BY-.001);
  box(.16,.018,.025,10,.058,BY-.022);box(.07,.013,.023,10,.115,BY-.034);for(let i=0;i<3;i++)box(.004,.003,.024,5,.095+i*.012,BY-.042);
  box(.036,.094,.027,10,-.016,-.004).rotation.z=.2;for(const s of[-1,1])box(.026,.06,.002,5,-.018,-.008,s*.0142).rotation.z=.2;box(.012,.014,.02,5,-.036,BY-.006);
  box(.046,.004,.012,10,.036,.008);box(.004,.024,.012,10,.059,.02);box(.004,.017,.006,7,.03,.02).rotation.z=-.25;
  const mg=new THREE.Group();g.add(mg);box(.03,.012,.026,5,-.027,-.055,0,mg).rotation.z=.2;box(.024,.07,.018,2,-.02,-.02,0,mg).rotation.z=.2;
  Object.assign(g.userData,{grip:V(-.016,-.006,0),muzzle:V(.17,BY-.001,0),sight:V(-.02,BY+.021,0),mag:mg,slide:sl,eject:V(.07,BY+.01,.02)})}
 if(t=='dmr'){const BY=.058; // wooden stock and handguard, steel receiver, straight magazine, a scope
  box(.21,.05,.034,2,.05,.046);box(.05,.014,.002,5,.07,.056,.0175);box(.2,.006,.02,5,.05,.074);
  box(.2,.038,.036,3,.255,.044);add(rod(.0085,.34,14),2,.51,BY);box(.022,.026,.022,2,.39,BY+.004);add(rod(.012,.06,12),5,.69,BY);for(let i=0;i<3;i++)box(.006,.026,.004,5,.672+i*.014,BY);add(new THREE.CircleGeometry(.005,12).rotateY(Math.PI/2),5,.7203,BY);
  const st=new THREE.Shape();[[-.055,.07],[-.055,.018],[-.12,0],[-.3,-.03],[-.31,.062],[-.16,.072]].forEach((p,i)=>i?st.lineTo(p[0],p[1]):st.moveTo(p[0],p[1]));st.closePath();add(new THREE.ExtrudeGeometry(st,{depth:.024,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:3}).translate(0,0,-.012),3);box(.012,.1,.036,5,-.316,.016);
  box(.03,.085,.026,3,-.014,-.036).rotation.z=.3;box(.052,.004,.012,2,.044,-.012);box(.004,.03,.012,2,.069,.004);box(.004,.02,.006,7,.038,.006).rotation.z=-.25;
  const mg=new THREE.Group();g.add(mg);box(.045,.1,.024,2,.1,-.03,0,mg);box(.048,.01,.026,5,.1,-.082,0,mg);scope(.03,.108,.2,.0145);
  Object.assign(g.userData,{grip:V(-.016,-.04,0),fore:V(.26,.015,0),muzzle:V(.722,BY,0),mag:mg,eject:V(.07,.06,.03)})}
 if(t=='sniper'){const BY=.058; // heavy barrel with a big brake, bolt, stock with a cheek rest, folded bipod, big scope
  box(.25,.05,.038,2,.04,.05);box(.06,.016,.002,5,.06,.058,.0195);add(rod(.0118,.52,16),2,.5,BY);box(.07,.034,.03,5,.79,BY);for(const x of[.772,.79,.808])box(.008,.036,.012,2,x,BY);add(new THREE.CircleGeometry(.0058,12).rotateY(Math.PI/2),5,.8256,BY);
  box(.27,.044,.04,10,.275,.036);for(const s of[-1,1])add(rod(.005,.2,8),5,.31,.006,s*.016).rotation.z=.04;box(.03,.016,.04,5,.4,.012);
  box(.2,.03,.034,10,-.16,.05);box(.14,.022,.03,10,-.19,.012).rotation.z=.12;box(.11,.022,.032,5,-.19,.078);box(.016,.11,.038,5,-.265,.036);box(.02,.05,.026,10,-.24,-.005);
  box(.03,.088,.027,10,-.014,-.04).rotation.z=.26;box(.052,.004,.012,2,.046,-.014);box(.004,.03,.012,2,.071,.002);box(.004,.02,.006,7,.04,.004).rotation.z=-.25;
  const bo=new THREE.Group();bo.position.y=BY;g.add(bo);add(new THREE.CylinderGeometry(.0055,.0055,.05,10).rotateX(Math.PI/2),7,-.03,.002,.036,bo);add(new THREE.SphereGeometry(.0105,12,10),5,-.03,-.001,.064,bo);
  const mg=new THREE.Group();g.add(mg);box(.06,.05,.026,2,.09,.002,0,mg);box(.062,.008,.028,5,.09,-.026,0,mg);scope(.03,.118,.27,.0185);
  Object.assign(g.userData,{grip:V(-.016,-.044,0),fore:V(.27,.008,0),muzzle:V(.83,BY,0),mag:mg,bolt:bo,eject:V(.06,.06,.03)})}
 if(t=='lmg'){const BY=.06; // long receiver with a top cover, ammunition box with a belt, heavy barrel with a shield, carry handle, bipod
  box(.3,.07,.046,2,.06,.045);box(.22,.014,.042,5,.05,.087);box(.18,.006,.02,5,.05,.097);for(let i=0;i<11;i++)box(.005,.004,.021,2,-.02+i*.015,.101);optic(.02,.103);
  add(rod(.0115,.34,14),2,.38,BY);box(.2,.034,.038,5,.31,BY+.002);for(const x of[.24,.29,.34,.39])for(const s of[-1,1])box(.03,.01,.002,10,x,BY+.004,s*.0195);add(rod(.015,.06,12),5,.58,BY);add(new THREE.CircleGeometry(.006,12).rotateY(Math.PI/2),5,.6103,BY);
  for(const x of[.17,.29])box(.008,.04,.008,5,x,.112);box(.13,.008,.012,5,.23,.134);
  for(const s of[-1,1])add(rod(.0045,.19,8),5,.44,.03,s*.018).rotation.z=.06;box(.02,.02,.05,5,.53,.04);
  box(.17,.06,.036,10,-.18,.05);box(.016,.11,.04,5,-.27,.04);box(.09,.014,.02,10,-.19,.008).rotation.z=.2;
  box(.03,.088,.027,10,-.014,-.04).rotation.z=.28;box(.052,.004,.012,2,.046,-.014);box(.004,.03,.012,2,.071,.002);box(.004,.02,.006,7,.04,.004).rotation.z=-.25;
  const mg=new THREE.Group();g.add(mg);box(.1,.11,.075,10,.1,-.05,-.002,mg);box(.104,.012,.079,5,.1,.004,-.002,mg);for(let i=0;i<5;i++)box(.008,.026,.008,4,.066+i*.012,.016+i*.004,.03,mg);
  Object.assign(g.userData,{grip:V(-.016,-.044,0),fore:V(.26,0,0),muzzle:V(.612,BY,0),mag:mg,eject:V(.08,.05,.035)})}
 if(t=='rocket'){const BY=.06; // launch tube with flared ends, two grips, a sight, a shoulder rest, and the rocket sitting in the front
  add(rod(.046,.86,22),2,.03,BY);add(rod(.052,.07,22),5,.44,BY);add(new THREE.CylinderGeometry(.064,.046,.12,22,1,true).rotateZ(Math.PI/2),5,-.45,BY);add(rod(.05,.03,22),5,-.2,BY);add(rod(.05,.03,22),5,.2,BY);
  add(new THREE.CircleGeometry(.04,20).rotateY(-Math.PI/2),5,-.398,BY);box(.14,.03,.07,5,-.25,BY-.055);
  box(.03,.09,.027,10,0,-.03).rotation.z=.25;box(.05,.004,.012,2,.058,-.004);box(.004,.03,.012,2,.083,.012);box(.004,.02,.006,7,.05,.012).rotation.z=-.25;box(.028,.08,.026,10,.2,-.025);
  box(.06,.012,.03,5,.04,BY+.05);optic(.04,BY+.058);
  const rk=new THREE.Group();g.add(rk);add(rod(.04,.1,18),10,.47,BY,0,rk);add(new THREE.ConeGeometry(.04,.15,18).rotateZ(-Math.PI/2),4,.595,BY,0,rk);add(rod(.041,.012,18),7,.515,BY,0,rk);
  Object.assign(g.userData,{grip:V(0,-.03,0),fore:V(.2,-.03,0),muzzle:V(.5,BY,0),rocket:rk,eject:V(0,0,0)})}
 return g}
