from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':390,'height':760},device_scale_factor=3,is_mobile=True,has_touch=True);pg=c.new_page();pg.set_default_timeout(250000);pg.on('pageerror',lambda e:print('E:',str(e)[:200]))
    pg.goto('file:///home/claude/antcall/dist/index.html?still=1&q=1');pg.wait_for_function('window.READY===1')
    print(pg.evaluate("""()=>{G.go();const gl=G.ren.getContext(),px=new Uint8Array(4),o=[];while(G.ants.length<40)G.newAnt(5,14);G.P.x=6;G.P.z=16;G.C.yaw=.8;G.C.man=99;for(let i=0;i<20;i++){while(G.lvq())G.pick(0);G.go();G.step(1/30);G.uc(1/30)}
    const T=(n,k=4)=>{G.render(.03);G.render(.03);const t=performance.now();for(let i=0;i<k;i++){G.render(.03);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}o.push(n+' '+((performance.now()-t)/k|0))};
    T('base');G.setLv(1);G.setLv(2);T('q0 1.6');G.setLv(3);T('q0 1.5 .62');G.setLv(5);T('q0 1.2');G.setLv(1);T('q1 1.6 .85');
    const S=G.scene,f=S.onBeforeRender;const no={};
    const R=G.ren,rb=R.renderBufferDirect;
    const by=(name,pred)=>{R.renderBufferDirect=function(cam,sc,g,m,ob,gr){if(pred(m,ob,cam))return;return rb.call(R,cam,sc,g,m,ob,gr)};T(name);R.renderBufferDirect=rb};
    by('no scene at all',(m,ob)=>!(m.isShaderMaterial&&ob.geometry.attributes.position.count===3));
    by('no shadow pass',(m,ob,cam)=>cam.isOrthographicCamera&&m.isMeshDepthMaterial);
    by('no physical',(m)=>m.type==='MeshPhysicalMaterial');
    by('no instanced std',(m,ob)=>ob.isInstancedMesh&&m.type==='MeshStandardMaterial');
    by('no mesh std',(m,ob)=>!ob.isInstancedMesh&&m.type==='MeshStandardMaterial');
    by('no shadermat',(m,ob)=>m.isShaderMaterial&&ob.geometry.attributes.position.count!==3);
    by('no ground',(m,ob)=>ob.geometry.attributes.aE);
    const bg=S.background;S.background=null;T('no sky');S.background=bg;
    S.traverse(q=>{if(q.isMesh)q.receiveShadow=false});T('no receive(maybe same)');
    return o.join(' | ')}"""));b.close()
