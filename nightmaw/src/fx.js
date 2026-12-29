// Sparks, smoke, bolts, rings: one pool of soft camera-facing squares
import * as T from 'three';
const N = 1400;
export function makeFx(scene) {
  const g = new T.InstancedBufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), aC = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), aV = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [aP, aC, aV]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('aP', aP); g.setAttribute('aC', aC); g.setAttribute('aV', aV);
  // kind: 0 spark streak, 1 soft glow, 2 smoke, 3 ring, 4 flame
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aP,aC,aV;varying vec2 u;varying vec4 c;varying float k;void main(){u=position.xy;c=aC;k=aV.w;vec4 v=viewMatrix*vec4(aP.xyz,1.);vec2 q=position.xy*aP.w;
      if(k<.5){vec2 d=(viewMatrix*vec4(aV.xyz,0.)).xy;float l=length(d);d=l>.001?d/l:vec2(0,1);q=d*position.y*(aP.w+l*.018)+vec2(-d.y,d.x)*position.x*aP.w*.32;}else if(k<4.5&&k!=3.){float a=aV.x;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;}
      v.xy+=q;gl_Position=projectionMatrix*v;if(k==3.){vec3 w=aP.xyz+vec3(position.x,0.,position.y)*aP.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}}`,
    fragmentShader: `varying vec2 u;varying vec4 c;varying float k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float r=length(u);if(k<.5){float a=max(0.,1.-abs(u.x))*max(0.,1.-abs(u.y));gl_FragColor=vec4(c.rgb*a*a*c.a*2.,0.);}else if(k<1.5){float a=max(0.,1.-r);gl_FragColor=vec4(c.rgb*(a*a*.6+pow(a,6.)*3.)*c.a,0.);}
      else if(k<2.5){float a=smoothstep(1.,.1,r)*(.3+.9*n(u*2.3+c.a*3.)*n(u*5.+7.))*c.a;gl_FragColor=vec4(c.rgb*a,a);}else if(k<3.5){float a=smoothstep(.22,.0,abs(r-.78));gl_FragColor=vec4(c.rgb*a*c.a,0.);}
      else{float a=smoothstep(1.,.0,r+.5*n(u*2.5+c.a*9.));gl_FragColor=vec4(c.rgb*a*c.a*1.6,a*.12);}}` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; scene.add(o); const P = []; const col = new T.Color;
  const fx = { P, add(k, x, y, z, vx, vy, vz, size, life, c, { a = 1, grow = 0, grav = 0, drag = 0, boost = 1 } = {}) { if (P.length >= N) P.shift(); col.set(c); P.push({ k, x, y, z, vx, vy, vz, s: size, t: 0, life, r: col.r * boost, g: col.g * boost, b: col.b * boost, a, grow, grav, drag, rot: Math.random() * 6, w: (Math.random() - .5) * 2 }); },
    burst(p, n, c, sp, { up = 0, size = .035, life = .5, grav = 9, boost = 5, dir, spread = 1 } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random() * 2 - 1, q = Math.sqrt(1 - e * e), v = sp * (.25 + Math.random()); let x = Math.cos(a) * q * spread, y = e * spread, z = Math.sin(a) * q * spread; if (dir) { x += dir.x; y += dir.y; z += dir.z; } fx.add(0, p.x, p.y, p.z, x * v, y * v + up, z * v, size * (.5 + Math.random()), life * (.4 + Math.random()), c, { grav, drag: 1.6, boost }); } },
    glow(p, c, size, life, boost = 4) { fx.add(1, p.x, p.y, p.z, 0, 0, 0, size, life, c, { boost }); },
    smoke(p, n, c, size, life, sp = .6, a = .5) { for (let i = 0; i < n; i++) fx.add(2, p.x + (Math.random() - .5) * size, p.y + (Math.random() - .5) * size, p.z + (Math.random() - .5) * size, (Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp, size * (.6 + Math.random() * .6), life * (.6 + Math.random() * .7), c, { a, grow: size * .9, drag: 1 }); },
    ring(x, y, z, r, life, c, boost = 4) { fx.add(3, x, y, z, 0, 0, 0, .2, life, c, { grow: r / life, boost }); },
    tick(dt, extra) { let j = 0; for (let i = 0; i < P.length; i++) { const p = P[i]; p.t += dt; if (p.t >= p.life) continue; P[j++] = p; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.grav * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.grow * dt; p.rot += p.w * dt; if (p.grav > 0 && p.y < .03 && p.vy < 0) { p.y = .03; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } } P.length = j;
      let n = 0; const w = (x, y, z, s, r, gg, b, a, vx, vy, vz, k) => { if (n >= N) return; aP.setXYZW(n, x, y, z, s); aC.setXYZW(n, r, gg, b, a); aV.setXYZW(n++, vx, vy, vz, k); };
      for (const p of P) { const f = p.t / p.life, a = p.a * (p.k === 2 ? Math.min(1, f * 5) * (1 - f) : 1 - f * f); w(p.x, p.y, p.z, p.s, p.r, p.g, p.b, a, p.k ? p.rot : p.vx, p.vy, p.vz, p.k); } extra(w); g.instanceCount = n; for (const a of [aP, aC, aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } } };
  return fx;
}
