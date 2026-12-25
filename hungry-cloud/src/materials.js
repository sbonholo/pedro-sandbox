import * as THREE from 'three';
// uniforms shared by every material
export const U = { uTime: { value: 0 }, uCloud: { value: new THREE.Vector3() }, uR: { value: 1 }, uCut: { value: 1 }, uShore: { value: -999 }, uDeep: { value: new THREE.Color('#1c86c4') }, uShal: { value: new THREE.Color('#4fd3dc') }, uSky: { value: new THREE.Color('#bfe6ff') }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color('#fff') } };
const WAVE = `uniform float uTime; float wave(vec2 p){ return .24*sin(p.x*.24+uTime*1.1)+.17*sin(p.y*.31+uTime*1.35)+.09*sin((p.x+p.y)*.55+uTime*1.8); }`;
export const waveJS = (x, z, t) => 0.24 * Math.sin(x * 0.24 + t * 1.1) + 0.17 * Math.sin(z * 0.31 + t * 1.35) + 0.09 * Math.sin((x + z) * 0.55 + t * 1.8);
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const cache = {};
function make(key, { float = false, ground = false } = {}) {
  if (cache[key]) return cache[key];
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.6 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aM; varying vec2 vM; varying vec3 vWP;\n${WAVE}`)
      .replace('#include <color_vertex>', `vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif(aM.y>.5) vColor *= instanceColor;\n#endif\nvM = aM;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n${float ? 'transformed.y += wave(instanceMatrix[3].xz)/max(length(instanceMatrix[1].xyz),.05);' : ''}\nvWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vM; varying vec3 vWP; uniform vec3 uCloud; uniform float uR,uCut;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${ground ? 'diffuseColor.rgb *= .93+.09*vn(vWP.xz*.9)+.07*vn(vWP.xz*5.);' : `
        if(uCut>.5 && vWP.y>uR*.8){ vec3 ab=uCloud-cameraPosition; float L=length(ab); vec3 d=ab/L, ap=vWP-cameraPosition; float t=dot(ap,d); if(t<L-uR*.8){ float k=smoothstep(uR*1.3+.7,uR*1.75+1.2,length(ap-d*t)); if(k<.98 && k<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.96+.02) discard; } }`}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nif(vM.x>.5&&vM.x<1.5) roughnessFactor=.1;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nif(vM.x>.5&&vM.x<1.5) metalnessFactor=.45;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(vM.x>1.5) totalEmissiveRadiance += vColor*.85;`);
  };
  m.customProgramCacheKey = () => key;
  return cache[key] = m;
}
export const stdMat = ground => ground ? make('ground', { ground: true }) : make('std');
export const floatMat = () => make('float', { float: true });
let bm; export const bodyMat = () => bm || (bm = new THREE.MeshLambertMaterial({ vertexColors: true }));

export function waterMat(map, key) {
  U.uShore.value = map.shoreZ ?? -999;
  U.uDeep.value.set(key === 'ocean' ? '#1c62bd' : '#0f8fc0'); U.uShal.value.set(key === 'ocean' ? '#2f9fd8' : '#5fe0dc');
  const m = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.02, envMapIntensity: 0.75, transparent: key === 'beach' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vTop;\n${WAVE}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=vec3(normal); vTop=step(-1.,position.y); {vec2 p=(instanceMatrix*vec4(position,1.)).xz; float e=.6; if(vTop>.5) objectNormal=normalize(vec3(wave(p-vec2(e,0.))-wave(p+vec2(e,0.)),2.*e,wave(p-vec2(0.,e))-wave(p+vec2(0.,e))));}`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; if(vTop>.5) transformed.y+=wave((instanceMatrix*vec4(position,1.)).xz); vWP=(instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying float vTop; uniform float uTime,uShore; uniform vec3 uDeep,uShal;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p=vWP.xz; float n=vn(p*.05+uTime*.03), n2=vn(p*.35+vec2(uTime*.25,-uTime*.18));
        float dep=uShore>-900.?smoothstep(uShore+4.,uShore+42.,p.y+n*8.):.45+.55*n;
        vec3 col=mix(uShal,uDeep,dep);
        // soft net of light on the water
        float a=vn(p*.55+vec2(uTime*.32,uTime*.21)), b=vn(p*.62-vec2(uTime*.27,-uTime*.3)); float net=smoothstep(.085,.0,abs(a-b))*smoothstep(260.,30.,length(cameraPosition-vWP))*(uShore>-900.?1.:.55);
        col+=net*vec3(.17,.2,.2)*(1.-.35*dep);
        float crest=smoothstep(.72,.95,n2)*smoothstep(.12,.42,vWP.y+(uShore>-900.?1.:0.)); col=mix(col,vec3(.95,.99,1.),crest*.55);
        if(uShore>-900.){ float e=p.y-uShore+1.2+1.7*sin(p.x*.13)+.9*sin(p.x*.31+1.)+1.3*sin(uTime*.8); float f=smoothstep(2.6,0.,abs(e))*.9; f=max(f,smoothstep(1.,0.,abs(e-5.5-1.5*sin(uTime*.55+p.x*.06)))*.5*step(.38,n2)); col=mix(col,vec3(1.),f*(.55+.45*vn(p*2.2+uTime*.5))); diffuseColor.a=clamp(max(smoothstep(-1.5,9.,e)*.9+.05,f),0.,1.)*step(-6.,e); diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(8.,20.,e)); }
        if(vTop<.5) col=uDeep*.9;
        diffuseColor.rgb=col;`);
  };
  m.customProgramCacheKey = () => 'water';
  return m;
}

/* the hero cloud: fluffy puffs with soft light and a bright rim */
export function cloudMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uTop: { value: new THREE.Color('#ffffff') }, uBot: { value: new THREE.Color('#a9c8ee') }, uRim: { value: new THREE.Color('#ffffff') }, uRain: { value: 0 }, uFlash: { value: 0 }, uWob: { value: 0 } },
    vertexShader: `attribute vec3 aC; attribute float aP,aO; varying float vO; varying vec3 vN,vW; varying vec3 vL; uniform float uTime,uWob;
      void main(){ vec3 n=normalize(position-aC); vec3 p=position; float w=sin(uTime*1.7+aP*6.3)*.035+uWob*sin(uTime*15.+aP*9.)*.05;
      p+=n*(w+.022*sin(p.x*13.+uTime*1.3)*sin(p.y*12.)*sin(p.z*14.+uTime)); p+=aC*w*.6;
      vec3 bn=normalize(mix(n,normalize(position+vec3(0.,.12,0.)),.3)); vN=normalize(mat3(modelMatrix)*bn); vO=aO; vL=p; vec4 wp=modelMatrix*vec4(p,1.); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `varying float vO; varying vec3 vN,vW,vL; uniform vec3 uTop,uBot,uRim,uSun,uSunC; uniform float uRain,uFlash,uTime;
      vec3 hsv(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); }
      void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float d=dot(N,normalize(uSun))*.5+.5; d=smoothstep(.12,.92,d); float up=smoothstep(-.95,.7,vL.y+N.y*.35);
      vec3 top=uTop; if(uRain>.5) top=mix(vec3(1.),hsv(fract(vL.x*.32+vL.y*.15+uTime*.05)),.42);
      float o=smoothstep(0.,1.,vO); vec3 c=mix(uBot,top,clamp((d*.72+up*.42)*(.62+.38*o),0.,1.)); c*=mix(vec3(1.),uSunC,.22*d); c*=.9+.1*o; float f=pow(1.-max(dot(N,V),0.),2.6); c+=uRim*f*.34*(.4+d); c+=uFlash*vec3(.9,.95,1.);
      gl_FragColor=vec4(c*1.02,1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
