from shot import run
import re,sys
s=open('s61.py').read();ns={'__name__':'x'};exec(s[:s.index('ks=sys')],ns);pre=ns['pre']
M='''window.meas=()=>{const R=G.ren,o={};const gl=R.getContext();let t=0,c=0,tS=0,cS=0;const by={};const sh=R.shadowMap;const f=R.renderBufferDirect.bind(R);
R.renderBufferDirect=function(cam,sc,g,m,ob,gr){const n=(g.index?Math.min(g.index.count,g.drawRange.count):g.attributes.position.count)/3*(ob.isInstancedMesh?ob.count:1);const S=cam.isOrthographicCamera&&ob.castShadow&&(m.isMeshDepthMaterial||m.type==='MeshDepthMaterial');if(S){tS+=n;cS++}else{t+=n;c++}const k=(S?'S ':'')+(ob.isInstancedMesh?'I':'M')+Math.round(n/(ob.isInstancedMesh?ob.count||1:1))+' '+(m.name||m.type.replace('Mesh','').replace('Material',''));by[k]=by[k]||[0,0];by[k][0]+=n;by[k][1]++;return f(cam,sc,g,m,ob,gr)};R.shadowMap.needsUpdate=true;G.render(.03);R.renderBufferDirect=f;
return 'main '+(t/1e3|0)+'k/'+c+' shadow '+(tS/1e3|0)+'k/'+cS+' :: '+Object.entries(by).sort((a,b)=>b[1][0]-a[1][0]).slice(0,22).map(([k,v])=>k+'='+(v[0]/1e3|0)+'k/'+v[1]).join(', ')};'''
pre=pre[:-len("return 1}")]+M+"return 1}"
V="G.P.gl=null;team(%d,%d,40);G.C.yaw=%s;G.C.man=9;game(12);"
def mk(x,z,y):return "()=>{"+V%(x,z,y)+"return meas()}"
run([('_p',pre),('_nest',mk(6,16,'.8')),('_nest2',mk(6,16,'3.4')),('_garden',mk(3,80,'0')),('_lake',mk(104,130,'0')),('_big',mk(229,104,'1.2')),('_fly',"()=>{G.P.x=G.DF.x+2;G.P.z=G.DF.z;G.fly();G.inp.y=-1;game(100);G.inp.y=0;return meas()}")],390,760)
