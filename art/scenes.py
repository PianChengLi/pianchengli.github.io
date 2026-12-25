"""七個紙雕場景的 Blender 腳本（用 bpy 套件執行，不必開 Blender 視窗）
用法：python scenes.py <場景 0-6> <t|full>
  t    快速預覽，輸出 preview/<場景>.png
  full 正式輸出四層與輪廓，存到 layers/，再執行 pack.py 打包成 ../site/s<場景>.js
場景：0 封面載波 / 1 Instagram / 2 Threads / 3 LINE / 4 GitHub / 5 Facebook / 6 Stay in touch
"""
import bpy,sys,math,random,warnings
warnings.filterwarnings('ignore')
from mathutils import Vector as V,noise
which=int(sys.argv[1]); Q=sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; col=S.collection
lin=lambda h:tuple((lambda c:c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(1,3,5))
M={}
def mat(h,rough=.88):
    if h in M:return M[h]
    m=bpy.data.materials.new(h); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; I=b.inputs; I['Roughness'].default_value=rough; I['Sheen Weight'].default_value=.25; I['Specular IOR Level'].default_value=.25
    N=lambda k:t.nodes.new('ShaderNode'+k); L=t.links.new; tc=N('TexCoord')
    a=N('TexNoise');a.inputs['Scale'].default_value=55;a.inputs['Detail'].default_value=8;a.inputs['Roughness'].default_value=.68;L(tc.outputs['Object'],a.inputs['Vector'])
    mp=N('Mapping');mp.inputs['Scale'].default_value=(9,70,9);mp.inputs['Rotation'].default_value=(0,0,.5);L(tc.outputs['Object'],mp.inputs[0]);f=N('TexNoise');f.inputs['Scale'].default_value=1.6;f.inputs['Detail'].default_value=5;L(mp.outputs[0],f.inputs['Vector'])
    c=N('TexNoise');c.inputs['Scale'].default_value=1.1;c.inputs['Detail'].default_value=3;L(tc.outputs['Object'],c.inputs['Vector'])
    ad=N('Math');ad.operation='ADD';L(a.outputs[0],ad.inputs[0]);mu=N('Math');mu.operation='MULTIPLY';mu.inputs[1].default_value=.7;L(f.outputs[0],mu.inputs[0]);L(mu.outputs[0],ad.inputs[1])
    bp=N('Bump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.018;L(ad.outputs[0],bp.inputs['Height'])
    b2=N('Bump');b2.inputs['Strength'].default_value=.5;b2.inputs['Distance'].default_value=.12;L(c.outputs[0],b2.inputs['Height']);L(b2.outputs[0],bp.inputs['Normal']);L(bp.outputs[0],I['Normal'])
    r=N('ValToRGB');x=lin(h);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[1].position=.72;r.color_ramp.elements[0].color=(*[k*.86 for k in x],1);r.color_ramp.elements[1].color=(*[min(1,k*1.07) for k in x],1);L(a.outputs[0],r.inputs[0]);L(r.outputs[0],I['Base Color']);M[h]=m;return m
LAY={0:[],1:[],2:[],3:[]}
def cur(splines,h,z,th,L,bev=.018):
    c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH'
    for P in splines:
        s=c.splines.new('POLY');s.points.add(len(P)-1)
        for p,q in zip(s.points,P):p.co=(q[0],q[1],0,1)
        s.use_cyclic_u=True
    c.extrude=th/2;c.bevel_depth=bev;c.bevel_resolution=3;c.offset=-bev;c.materials.append(mat(h));o=bpy.data.objects.new('p',c);col.objects.link(o);o.location=(0,0,z);LAY[L].append(o);return o
W=[(-9,-11),(9,-11),(9,11),(-9,11)]
def circ(x,y,r,n=140,wob=0,sd=0,sy=1): return [(x+(r+wob*noise.noise(V((math.cos(a)*1.3+sd,math.sin(a)*1.3,sd*2.1))))*math.cos(a),y+(r+wob*noise.noise(V((math.cos(a)*1.3+sd,math.sin(a)*1.3,sd*2.1))))*math.sin(a)*sy) for a in [2*math.pi*i/n for i in range(n)]]
def rr(x,y,w,h,r,n=10): return [(x+cx+r*math.cos(math.radians(a0+90*i/n)),y+cy+r*math.sin(math.radians(a0+90*i/n))) for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)) for i in range(n+1)]
def strip(P,h,z,H,L,th=.055,cyc=False):
    c=bpy.data.curves.new('r','CURVE');c.dimensions='3D';s=c.splines.new('POLY');s.points.add(len(P)-1)
    for p,q in zip(s.points,P):p.co=(q[0],q[1],0,1)
    s.use_cyclic_u=cyc;s.use_smooth=True;c.extrude=H/2;c.materials.append(mat(h));o=bpy.data.objects.new('r',c);col.objects.link(o);o.location=(0,0,z+H/2);m=o.modifiers.new('so','SOLIDIFY');m.thickness=th;m.offset=0;b=o.modifiers.new('b','BEVEL');b.width=.012;b.segments=2;LAY[L].append(o);return o
def wave(y,a,f,ph,sd=0): return [(-9+18*i/160,y+a*math.sin(f*(-9+18*i/160)+ph)+a*.45*math.sin(f*2.3*(-9+18*i/160)+ph*1.7+sd)) for i in range(161)]
def hill(top): return top+[(9,-11),(-9,-11)]
def cat(P,n=26,cyc=False):
    o=[];k=len(P)
    for i in range(k if cyc else k-1):
        a,b,c,d=(P[(i-1)%k],P[i],P[(i+1)%k],P[(i+2)%k]) if cyc else (P[max(i-1,0)],P[i],P[i+1],P[min(i+2,k-1)])
        for j in range(n): t=j/n; o.append(tuple(.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in(0,1)))
    return o if cyc else o+[P[-1]]
base=lambda h:cur([W],h,-.05,.05,0)
IV,CL,CH,SG,BL,RS='#ebe4d5','#cf6f4e','#2b2926','#7f9476','#6b8aa8','#b9573f'
if which==0:  # 封面：載波。紙從上到下一階一階往下降，陰影落在下一張；邊緣旁有平行的細線
    X=[-7+14*i/520 for i in range(521)]
    env=lambda x,c,w:math.exp(-((x-c)/w)**2)
    def wv(x,k,A,c=.35): return A*env(x,c+.06*k,1.75)*math.cos(x*4.7+k*.42)+.10*math.sin(x*.9+k*.25)
    top=[(4.62,.20,'#f3ecdd'),(4.22,.34,'#ece2cf'),(3.80,.46,'#f1e9d9'),(3.38,.55,'#d6744f'),(2.96,.60,'#e4d3b8'),(2.50,.58,'#f0e7d6'),(2.02,.50,'#e6d9c2'),(1.50,.36,'#efe6d5')]
    bot=[(-2.55,.30,'#e9dfcb'),(-2.98,.42,'#e3c9a6'),(-3.42,.48,'#dfa27c'),(-3.88,.46,'#d6744f')]
    base('#a94a2c'); n=len(top)+len(bot)
    for k,(y,A,h) in enumerate(top+bot):
        z=1.62-k*.135; L=3 if k<4 else 2 if k<8 else 1; ph=k if k<8 else k+2; E=[(x,y+wv(x,ph,A)) for x in X]
        cur([E+[(7,11),(-7,11)]],h,z,.05,L,.013)
        for q,(d,c) in enumerate({1:[(.10,'#2b2723')],2:[(.09,'#b98a4e'),(.15,'#b98a4e')],4:[(.10,'#2b2723')],5:[(.09,'#c96a48')],6:[(.10,'#2b2723'),(.16,'#b98a4e')],8:[(.10,'#2b2723')],9:[(.10,'#8a3d24')]}.get(k,[])):
            strip([(x,yy+d+.02*q) for x,yy in E],c,z+.02,.03,L,.02)
if which==1:
    base('#ffe2b0'); cx,cy=1.1,2.45
    for n,(L,z,r,h) in enumerate(((1,.12,.62,'#f8c493'),(1,.36,1.02,'#f0a97a'),(2,.62,1.46,'#e38e66'),(2,.88,1.95,'#d47655'),(3,1.14,2.5,'#c46248'),(3,1.42,3.12,'#b2523c'))): cur([W,circ(cx-.045*n,cy-.012*n,r,200)],h,z,.12,L,.024)
    for n,r in enumerate((1.75,1.4,1.06,.74,.44)): cur([circ(-2.05,-3.75,r,160)],['#a34835','#b2523c','#c86a4d','#de8a63','#f6c08e'][n],1.62+.17*n,.1,3)
if which==2:
    base('#ebe6da'); cur([hill(wave(2.2,.5,.55,.4))],'#e6e0d2',.2,.09,1); cur([hill(wave(-2.0,.5,.6,2.1))],'#efeade',.5,.09,2)
    P=[(-6,3.1),(-3.4,2.5),(-1.6,3.5),(-.4,4.6),(-1.5,5.2),(-2.3,4.1),(-.9,2.5),(1.1,2.1),(2.3,3.1),(1.7,4.1),(.8,3.3),(1.8,1.9),(4,1.55),(6.5,2.2)]
    strip(cat(P),CH,.72,.62,3,.06); Q2=[(-6.5,-2.2),(-3.6,-2.55),(-1.9,-3.6),(-.5,-3.1),(-1.0,-2.2),(-1.9,-2.9),(-.6,-4.5),(1.4,-4.2),(2.4,-3.0),(4,-2.6),(6.5,-3.6)]
    strip(cat(Q2),CL,.72,.5,3,.06)
import numpy as np
from contourpy import contour_generator
gx=np.linspace(-9,9,721);gy=np.linspace(-11,11,881);GX,GY=np.meshgrid(gx,gy)
def lev(F,l):
    o=[]
    for P in contour_generator(gx,gy,F).lines(l):
        if len(P)<24: continue
        if np.hypot(*(P[0]-P[-1]))<1e-6: P=P[:-1]
        n=max(40,len(P)//3); k=np.linspace(0,len(P),n,endpoint=False).astype(int); o.append([tuple(q) for q in P[k]])
    return o
def terr(F,L):  # [(層, 高度, 等高線, 顏色)]
    for l,z,v,h in L: cur([W]+lev(F,v),h,z,.11,l)
def seg(P):  # 到折線的距離
    D=np.full(GX.shape,99.)
    for a,b in zip(P,P[1:]):
        ax,ay=a;dx,dy=b[0]-ax,b[1]-ay;t=np.clip(((GX-ax)*dx+(GY-ay)*dy)/(dx*dx+dy*dy+1e-9),0,1);D=np.minimum(D,np.hypot(GX-ax-t*dx,GY-ay-t*dy))
    return D
def sbox(x,y,w,h,r): qx=np.abs(GX-x)-w/2+r;qy=np.abs(GY-y)-h/2+r;return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
smin=lambda a,b,k:-np.log(np.exp(-a*k)+np.exp(-b*k))/k
from shapely.geometry import LineString,Polygon,box as sbx
from shapely.ops import unary_union
def poly(g,h,z,th,L,bev=.014):
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.is_empty: continue
        cur([list(p.exterior.coords)[:-1]]+[list(q.coords)[:-1] for q in p.interiors],h,z,th,L,bev)
if which==3:  # 語音訊息的聲波：一說一答
    base('#4f6549'); r=random.Random(21)
    def wavebar(y,A,x0,x1,dx,w,L,z,cols,ph,sd):
        q=random.Random(sd); x=x0; k=0
        while x<x1:
            v=abs(.62*math.sin(x*1.15+ph)+.3*math.sin(x*2.7+ph*2)+.22*(q.random()-.5)); hh=max(w*1.02,A*(.14+v)); c=cols[k%len(cols)] if isinstance(cols,list) else cols
            cur([rr(x,y,w,hh,w/2-.002,8)],c,z+.0*k,.13,L,.03); x+=dx; k+=1
    wavebar(3.15,3.9,-3.9,4.0,.46,.25,1,.18,'#5f7857',.4,1); wavebar(3.0,2.9,-3.67,4.0,.46,.25,2,.6,['#8ea583','#7c9572'],1.3,2)
    wavebar(-3.55,3.0,-3.9,4.0,.46,.25,1,.18,'#5f7857',2.2,3); wavebar(-3.5,2.2,-3.67,4.0,.46,.25,2,.6,['#7c9572','#8ea583'],3.1,4)
    q=random.Random(8)
    for i in range(9): x=-.55+i*.46*.78; hh=.3+1.5*abs(math.sin(i*.72+.5))*(.75+.4*q.random()); cur([rr(x,3.0,.21,hh,.1,8)],'#f3ecdc' if i!=5 else CL,1.1,.15,3,.03)
    for i in range(7): x=-2.35+i*.46*.78; hh=.28+1.05*abs(math.sin(i*.8+.9)); cur([rr(x,-2.75,.21,hh,.1,8)],'#f3ecdc' if i!=2 else CL,1.1,.15,3,.03)
if which==4:  # 分支線束＋貢獻格
    base('#23211e'); r=random.Random(4)
    def bundle(P,off,w,cols,L,z,ends=None):
        c=LineString(P)
        for k,o in enumerate(off):
            l=c if abs(o)<1e-6 else c.offset_curve(o,join_style=2,mitre_limit=3)
            if ends and ends[k] is not None: a,b=ends[k]; T=l.length; from shapely.ops import substring; l=substring(l,a*T,b*T)
            poly(l.buffer(w/2,cap_style=1,join_style=1,quad_segs=8),cols[k%len(cols)],z,.1,L)
            if ends and ends[k] is not None:
                for t,(x,y) in ((ends[k][0],l.coords[0]),(ends[k][1],l.coords[-1])):
                    if 0<t<1: cur([circ(x,y,.17,40),circ(x,y,.075,30)],cols[k%len(cols)],z+.1,.16,L)
    # 溝槽底板
    g=[LineString([(-7,3.55),(-1.9,3.55),(-.35,2.0),(7,2.0)]).buffer(1.02,cap_style=2,join_style=2),LineString([(-7,-2.35),(.4,-2.35),(1.9,-3.85),(7,-3.85)]).buffer(.98,cap_style=2,join_style=2)]
    full=sbx(-9,-11,9,11); poly(full.difference(unary_union(g)),'#34312d',.2,.1,1)
    n1=[k*.31-.775 for k in range(6)]
    bundle([(-7,3.55),(-1.9,3.55),(-.35,2.0),(7,2.0)],n1,.17,['#5a6b4e','#7f9571','#a9bd97','#efe8d8','#7f9571','#5a6b4e'],2,.36,[None,(0,.63),None,None,(.36,1),None])
    n2=[k*.31-.775 for k in range(6)]
    bundle([(-7,-2.35),(.4,-2.35),(1.9,-3.85),(7,-3.85)],n2,.17,['#5a6b4e','#a9bd97','#7f9571','#5a6b4e','#efe8d8','#7f9571'],2,.36,[None,None,(0,.47),(.3,1),None,None])
    # 橘色分支：跨過整束再接回去
    cl=LineString([(-3.35,3.24),(-2.6,3.24),(-1.35,4.45),(1.1,4.45),(2.55,3.0),(2.55,2.6)]); poly(cl.buffer(.085,join_style=1),CL,.78,.11,3)
    cl=LineString([(-2.5,-3.95),(-1.3,-3.95),(-.3,-2.95),(.55,-2.95)]); poly(cl.buffer(.085,join_style=1),CL,.78,.11,3)
    for x,y in((-3.35,3.24),(2.55,2.55),(-2.5,-3.95),(.62,-2.95)): cur([circ(x,y,.22,48),circ(x,y,.1,36)],CL,.95,.22,3)
    for x,y in((-.1,4.45),): cur([circ(x,y,.2,48),circ(x,y,.09,36)],'#efe8d8',.95,.22,3)
    G=['#3f3c37','#47553d','#647a55','#8aa278','#b9cda6']
    def cells(x0,y0,nx,ny,sd):
        q=random.Random(sd)
        for i in range(nx):
            for j in range(ny):
                v=min(4,max(0,int(2.1+2.0*noise.noise(V((i*.35+sd,j*.4,1.7)))*1.6+q.uniform(-1.2,1.2)))); cur([rr(x0+i*.3,y0+j*.3,.235,.235,.05,4)],G[v],.3+.07*v,.09+.05*v,1 if v<3 else 2,.012)
    cells(.95,3.42,12,2,3); cells(.95,4.75,12,3,5); cells(-3.7,1.45,8,3,7) if 0 else None; cells(-3.6,4.72,8,3,9); cells(1.95,-2.55,9,2,11) if 0 else None; cells(-3.65,-4.95,9,3,13); cells(1.75,-2.62,8,3,15)
if which==5:  # 摺扇：從一個點往外散開
    base('#e9dcc4')
    def fan(cx,cy,R,n,a0,a1,h,z,H,L,r0=.0,tooth=.13):
        vs=[];fs=[];M=2*n
        for i in range(M+1):
            a=math.radians(a0+(a1-a0)*i/M); up=i%2; 
            for t in (r0,R+(tooth if up else -tooth*.4)):
                vs.append((cx+t*math.cos(a),cy+t*math.sin(a),z+(H*(t/R)**.6 if up else 0)))
        for i in range(M): a=2*i; fs.append((a,a+1,a+3,a+2))
        me=bpy.data.meshes.new('fan');me.from_pydata(vs,[],fs);me.materials.append(mat(h));o=bpy.data.objects.new('fan',me);col.objects.link(o);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.025;b=o.modifiers.new('b','BEVEL');b.width=.012;b.segments=2;LAY[L].append(o)
    cur([W],'#587692',-.02,.02,0,.004)
    cx,cy=1.55,5.0
    fan(cx,cy,4.25,46,170,372,'#6f8eab',.12,.2,1); fan(cx,cy,3.25,40,168,374,'#9db6c9',.5,.2,2); fan(cx,cy,2.2,32,166,376,'#efe3cb',.92,.18,3); fan(cx,cy,1.15,22,160,380,CL,1.25,.14,3)
    dx,dy=-2.0,-5.55
    fan(dx,dy,3.75,44,-15,195,'#6f8eab',.12,.2,1); fan(dx,dy,2.85,36,-15,195,'#9db6c9',.5,.2,2); fan(dx,dy,1.95,28,-15,195,'#efe3cb',.92,.18,3)
if which==6:  # 結尾：濾波。五個平台的顏色像五束絲線，從晃動慢慢收成同一條線
    base('#e6d8bf'); X=[-4.6+9.4*i/420 for i in range(421)]
    ss=lambda a:max(0,min(1,a))**2*(3-2*max(0,min(1,a)))
    e=lambda x:ss((2.75-x)/6.6)
    f=lambda x:3.12-.17*x+.20*math.sin(x*.95+.5)
    for w,q,h,L,z in((1.75,.62,'#efe4d0',1,.22),(1.50,.36,'#f3ebdc',2,.52)):  # 誤差範圍：兩張紙往右收窄
        cur([[(x*1.5,f(x*1.5)-w*e(x*1.5)-q-.05*math.sin(x*2.2)) for x in X]+[(7.2,11),(-6.9,11)]],h,z,.06,L,.013)
    for g,(h,am) in enumerate((('#a94a2c',.30),('#7d946c',.34),('#2b2723',.30),('#b98a4e',.34),('#5f82a6',.30))):
        for j in range(7):
            u=(j-3)*.085; P=[(x,f(x)+e(x)*((2-g)*.62+u+am*math.sin(x*1.75+g*1.25+j*.07))) for x in X]
            strip(P,h,.80+.05*((g*2)%5)+.012*j,.10,2 if g in(1,3) else 3,.024 if j!=3 else .042)
    strip([(x,f(x)) for x in X],'#d6744f',1.12,.24,3,.062)
    strip([(x,-4.02+.16*math.sin(x*1.1+.4)) for x in [-7+14*i/260 for i in range(261)]],'#d6744f',.95,.3,3,.06)
def light(loc,sx,sy,e,c,t=(0,0,0)):
    l=bpy.data.lights.new('a','AREA');l.energy=e;l.color=c;l.shape='RECTANGLE';l.size=sx;l.size_y=sy;o=bpy.data.objects.new('a',l);col.objects.link(o);o.location=loc;o.rotation_euler=(V(t)-V(loc)).to_track_quat('-Z','Y').to_euler()
s=bpy.data.lights.new('sun','SUN');s.energy=3.3;s.angle=.05;s.color=(1,.93,.82);so=bpy.data.objects.new('sun',s);col.objects.link(so);so.rotation_euler=(V((0,0,0))-V((-5,6.2,5.2))).to_track_quat('-Z','Y').to_euler()
light((5,-4,9),8,8,260,(.85,.92,1))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.95,.96,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.42
c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=2*math.atan(4.75/16);co=bpy.data.objects.new('c',c);col.objects.link(co);co.location=(0,0,16);S.camera=co
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.use_denoising=True;S.cycles.max_bounces=4;S.render.use_persistent_data=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=.18;S.render.image_settings.file_format='PNG'
import os;D=os.path.dirname(os.path.abspath(__file__))+'/';os.makedirs(D+'preview',exist_ok=True);os.makedirs(D+'layers',exist_ok=True)
if Q=='t':
    S.render.resolution_x,S.render.resolution_y=(720,1080);S.cycles.samples=20;S.render.filepath=D+f'preview/{which}.png';bpy.ops.render.render(write_still=True)
else:
    S.render.resolution_x,S.render.resolution_y=960,1440;S.cycles.samples=16
    for k in range(4):
        for L in LAY:
            for o in LAY[L]: o.hide_render=L!=k
        S.render.film_transparent=k>0;S.render.image_settings.color_mode='RGBA' if k else 'RGB';S.render.filepath=D+f'layers/{which}_{k}.png';bpy.ops.render.render(write_still=True)

    m=bpy.data.materials.new('w1');m.use_nodes=True;t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial');t.links.new(e.outputs[0],o.inputs[0]);S.view_layers[0].material_override=m
    S.render.resolution_x,S.render.resolution_y=1440,2160;S.cycles.samples=12;S.cycles.use_denoising=False;S.cycles.max_bounces=0;S.view_settings.view_transform='Raw';S.view_settings.look='None'
    for k in (1,2,3):
        for L in LAY:
            for o in LAY[L]: o.hide_render=L!=k
        S.render.filepath=D+f'layers/{which}_{k}a.png';bpy.ops.render.render(write_still=True)
