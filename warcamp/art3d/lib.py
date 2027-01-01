"""Small helpers on top of Blender (pip install bpy). 1 Blender unit = 10 game units. x right, y away from us, z up."""
import bpy, numpy as np, math
D=bpy.data
def reset(w,h,spp=40,tr='Khronos PBR Neutral',exp=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
    c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=5;c.diffuse_bounces=2;c.glossy_bounces=2;c.transmission_bounces=3;c.transparent_max_bounces=8;c.caustics_reflective=False;c.caustics_refractive=False
    s.render.film_transparent=True;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform=tr;s.view_settings.exposure=exp;s.render.use_persistent_data=False;s.render.threads_mode='AUTO';return s
def lin(h): return tuple((int(h[i:i+2],16)/255)**2.2 for i in(1,3,5))+(1.,)
def light(sun=(-.7,-.35,.72),col='#fff0d0',e=4.2,amb='#a8c8ff',ae=.9,ang=2.5,gnd=None):
    l=D.lights.new('sun','SUN');l.energy=e;l.color=lin(col)[:3];l.angle=math.radians(ang);o=D.objects.new('sun',l);bpy.context.collection.objects.link(o)
    from mathutils import Vector;o.rotation_euler=Vector(sun).to_track_quat('Z','Y').to_euler()
    w=D.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;nt=w.node_tree;b=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground');b.inputs[0].default_value=lin(amb);b.inputs[1].default_value=ae
    if not nt.nodes.get('World Output'):
        out=nt.nodes.new('ShaderNodeOutputWorld');nt.links.new(b.outputs[0],out.inputs[0])
    return o
class Mat:
    """a little language for shaders: m.n('TexNoise',Scale=3).o('Color')"""
    def __init__(s,name,haze=None):
        s.m=D.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.t.nodes.clear();s.out=s.t.nodes.new('ShaderNodeOutputMaterial');s.haze=haze
    def n(s,ty,props=None,**k):
        o=s.t.nodes.new('ShaderNode'+ty)
        for a,b in(props or{}).items():setattr(o,a,b)
        for a,b in k.items():
            a=a.replace('_',' ');i=int(a[2:]) if a.startswith('in') and a[2:].isdigit() else a;s.set(o.inputs[i],b)
        return o
    def set(s,i,v):
        if isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,i)
        elif isinstance(v,bpy.types.Node):s.t.links.new(v.outputs[0],i)
        else:i.default_value=v
    def math(s,op,a,b=0.,c=None):
        o=s.t.nodes.new('ShaderNodeMath');o.operation=op;s.set(o.inputs[0],a);s.set(o.inputs[1],b)
        if c is not None:s.set(o.inputs[2],c)
        return o.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        o=s.t.nodes.new('ShaderNodeMix');o.data_type='RGBA';o.blend_type=mode;s.set(o.inputs[0],f);s.set(o.inputs[6],lin(a) if isinstance(a,str) else a);s.set(o.inputs[7],lin(b) if isinstance(b,str) else b);return o.outputs[2]
    def ramp(s,f,a=0.,b=1.,lo=0.,hi=1.):
        o=s.t.nodes.new('ShaderNodeMapRange');o.interpolation_type='SMOOTHSTEP';s.set(o.inputs[0],f)
        for i,v in zip((1,2,3,4),(a,b,lo,hi)):o.inputs[i].default_value=v
        return o.outputs[0]
    def noise(s,scale,detail=4,rough=.55,vec=None,stretch=None):
        v=vec or s.pos()
        if stretch:v=s.n('Mapping',Vector=v,Scale=stretch).outputs[0]
        return s.n('TexNoise',Vector=v,Scale=scale,Detail=detail,Roughness=rough).outputs[0]
    def pos(s): return s.n('NewGeometry').outputs['Position']
    def obj(s): return s.n('TexCoord').outputs['Object']
    def attr(s,n): return s.n('Attribute',{'attribute_name':n})
    def rand(s): return s.n('ObjectInfo').outputs['Random']
    def bsdf(s,col,rough=.8,metal=0.,bump=None,bs=.3,bd=.1,spec=.3,emit=None,es=0.,trans=None):
        b=s.n('BsdfPrincipled');s.set(b.inputs['Base Color'],lin(col) if isinstance(col,str) else col);s.set(b.inputs['Roughness'],rough);s.set(b.inputs['Metallic'],metal);s.set(b.inputs['Specular IOR Level'],spec)
        if bump is not None:s.set(b.inputs['Normal'],s.n('Bump',Strength=bs,Distance=bd,Height=bump).outputs[0])
        if emit is not None:s.set(b.inputs['Emission Color'],lin(emit) if isinstance(emit,str) else emit);s.set(b.inputs['Emission Strength'],es)
        sh=b.outputs[0]
        if trans:
            t=s.n('BsdfTranslucent');s.set(t.inputs[0],lin(col) if isinstance(col,str) else col);x=s.n('MixShader');s.set(x.inputs[0],trans);s.set(x.inputs[1],sh);s.set(x.inputs[2],t.outputs[0]);sh=x.outputs[0]
        if s.haze:
            c,a,z,mx=s.haze;f=s.ramp(s.n('CameraData').outputs['View Z Depth'],a,z,0.,mx);e=s.n('Emission');e.inputs[0].default_value=lin(c);e.inputs[1].default_value=1.;x=s.n('MixShader');s.set(x.inputs[0],f);s.set(x.inputs[1],sh);s.set(x.inputs[2],e.outputs[0]);sh=x.outputs[0]
        s.t.links.new(sh,s.out.inputs[0]);return s.m
# ---- meshes ----
def mesh(name,v,f,mats=(),mi=None,smooth=False,attrs=None,link=True,loc=(0,0,0),uvless=True):
    """v (N,3), f (M,3 or 4) numpy arrays"""
    v=np.asarray(v,np.float32);f=np.asarray(f,np.int32);me=D.meshes.new(name);k=f.shape[1];me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype=np.int32))
    try:me.polygons.foreach_set('loop_total',np.full(len(f),k,np.int32))
    except Exception:pass
    for m in mats:me.materials.append(m)
    if mi is not None:me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    me.polygons.foreach_set('use_smooth',np.full(len(f),bool(smooth)))
    for n,a in(attrs or{}).items():
        a=np.asarray(a,np.float32)
        if a.ndim==1:me.attributes.new(n,'FLOAT','POINT').data.foreach_set('value',a)
        else:me.attributes.new(n,'FLOAT_COLOR','POINT').data.foreach_set('color',np.c_[a,np.ones(len(a))].astype(np.float32).ravel())
    me.update(calc_edges=True);me.validate();o=D.objects.new(name,me);o.location=loc
    if link:bpy.context.collection.objects.link(o)
    return o
def grid(nx,ny):
    i=np.arange((nx-1)*(ny-1)).reshape(ny-1,nx-1);r=i//(nx-1);a=(i+r).ravel();return np.c_[a,a+1,a+nx+1,a+nx]
def put(o,loc,s=1.,rz=0.,rx=0.,ry=0.):
    q=D.objects.new(o.name,o.data);q.location=loc;q.scale=(s,)*3 if np.isscalar(s) else s;q.rotation_euler=(rx,ry,rz);bpy.context.collection.objects.link(q);return q
def scatter(o,P,S,rot=None,tilt=.12,rg=None):
    """many copies of o at P (N,3) with sizes S, spun at random"""
    rg=rg or np.random.default_rng(1);n=len(P);a=rg.uniform(0,2*np.pi,n) if rot is None else rot;S=np.broadcast_to(S,n)
    ux=np.c_[np.cos(a),np.sin(a),rg.normal(0,tilt,n)];uy=np.c_[-np.sin(a),np.cos(a),rg.normal(0,tilt,n)];h=S[:,None]*.5
    v=np.stack([P-ux*h-uy*h,P+ux*h-uy*h,P+ux*h+uy*h,P-ux*h+uy*h],1).reshape(-1,3);f=np.arange(4*n).reshape(n,4);e=mesh('inst',v,f);e.instance_type='FACES';e.use_instance_faces_scale=True;e.show_instancer_for_render=False;e.show_instancer_for_viewport=False;o.parent=e;return e
def mod(o,ty,**k):
    m=o.modifiers.new(ty,ty)
    for a,b in k.items():setattr(m,a,b)
    return o
def box(l,s,m,rz=0,rx=0,ry=0,bev=.06,seg=2):
    x,y,z=[q/2 for q in s];v=np.array([(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)]);f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];o=mesh('box',v,f,[m],loc=l);o.rotation_euler=(rx,ry,rz)
    if bev:mod(o,'BEVEL',width=bev,segments=seg,limit_method='NONE')
    return o
def lathe(l,prof,m,n=32,smooth=True,wob=0,rg=None,tw=None):
    """prof: list of (radius,height)"""
    p=np.array(prof,float);a=np.linspace(0,2*np.pi,n,endpoint=False);k=len(p);r=p[:,0][:,None]*np.ones(n)
    if wob:r=r*(1+wob*(tw(a[None],p[:,1][:,None])))
    v=np.stack([r*np.cos(a),r*np.sin(a),p[:,1][:,None]*np.ones(n)],-1).reshape(-1,3);f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)];return mesh('lathe',v,f,[m],smooth=smooth,loc=l)
def tube(pts,rad,m,n=8):
    P=np.array(pts,float);R=np.broadcast_to(rad,len(P));v=[];
    for i,p in enumerate(P):
        t=P[min(i+1,len(P)-1)]-P[max(i-1,0)];t/=np.linalg.norm(t)+1e-9;u=np.cross(t,(0,0,1.) if abs(t[2])<.9 else (1.,0,0));u/=np.linalg.norm(u);w=np.cross(t,u)
        for j in range(n):a=2*np.pi*j/n;v.append(p+R[i]*(np.cos(a)*u+np.sin(a)*w))
    f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(P)-1) for j in range(n)];return mesh('tube',v,f,[m],smooth=True)
def ico(sub=3):
    import bmesh;b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1);v=np.array([q.co[:] for q in b.verts]);b.verts.index_update();f=np.array([[q.index for q in g.verts] for g in b.faces]);b.free();return v,f
def nz3(p,s,seed=0):
    """cheap smooth noise from waves, about -1..1"""
    r=np.random.default_rng(seed);o=0
    for i in range(7):k=r.normal(0,1,3)*s*(1+.35*i);o=o+np.sin(p@k+r.uniform(0,6.3))/(1+.3*i)
    return o/3
def vn(x,y,seed=0):
    def h(a,b):q=np.sin(a*127.1+b*311.7+seed*17.3)*43758.5453;return q-np.floor(q)
    i=np.floor(x);j=np.floor(y);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v
def fbm(x,y,seed=0,o=4):
    r=0;a=.5
    for i in range(o):r=r+a*vn(x*2**i,y*2**i,seed+i);a*=.5
    return r
def render(path):
    s=bpy.context.scene;s.render.filepath=path;bpy.ops.render.render(write_still=True)
