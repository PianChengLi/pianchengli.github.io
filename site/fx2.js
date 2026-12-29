// 封面列出全部平台，點下去播動畫再打開 App
// 封面與 Instagram 用 Blender 渲染的紙雕圖（s6.js、s1.js）；其他四個平台的紙片全部即時畫，不用下載圖，放大也不會糊
self.FX=function(cv,S){
const gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL');if(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<12)throw Error('GPU');
const vs='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const com=`precision highp float;varying vec2 v;uniform vec2 rs,tl;uniform float p,t,wy;
float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 q){return n(q)*.55+n(q*2.1+7.)*.3+n(q*4.3+3.)*.15;}
// 寬螢幕看不到整張圖，取景往上移一點，主要圖案才會露出來；手機直式不受影響
vec2 cover(vec2 u,float z){float a=rs.x/rs.y,b=2./3.;vec2 k=a<b?vec2(a/b,1.):vec2(1.,b/a);return (u-.5)*k/z+vec2(.5,.5+.17*(1.-k.y));}
// 窗邊樹影：慢慢飄動的柔光
vec3 sun(vec2 u){vec2 q=vec2(u.x*rs.x/rs.y,u.y);q=mat2(.86,.5,-.5,.86)*q;float l=smoothstep(.36,.66,fb(q*vec2(3.2,2.)+vec2(t*.035,-t*.022)));return mix(vec3(.93,.922,.918),vec3(1.075,1.055,1.015),l);}
float grain(){return (h(gl_FragCoord.xy+fract(t)*61.)-.5);}
`;
const base=com+`uniform sampler2D A0,A1,A2,A3,AS,M,UI;uniform vec3 iA,iB,gA,gB,cA,cB;uniform vec2 ct;uniform float zA,k;
vec4 tx(sampler2D s,vec2 q){return texture2D(s,clamp(q,.002,.998));}
float fib(vec2 q){vec2 w=q*vec2(1000.,1500.);vec2 r=vec2(w.x*.82+w.y*.57,w.y*.82-w.x*.57);return n(w*.62)*.5+n(r*vec2(.09,.8))*.3+n(r.yx*vec2(.11,.7)+9.)*.2;}
// g：光源位置（圖的座標）與強度；gc：光的顏色；fl：換頁時加強的光；pu：往外擴散的光環半徑
vec3 sc(sampler2D L0,sampler2D L1,sampler2D L2,sampler2D L3,sampler2D Z,vec2 b,vec2 pv,float e,vec3 g,vec3 gc,float fl,float pu,float sw){
// 每層離開的時間錯開，近的先走，看起來像一圈圈疊起來再打開
vec2 v0=b-pv,sg=vec2(sign(e)),t0=tl*.022,d=vec2(.0135,-.0115)*(1.+max(e,0.)*1.6);float a=abs(e),e1=sg.x*pow(a,1.55)*.3,e2=sg.x*pow(a,1.25)*.66,e3=sg.x*a*1.08;
vec2 q1=b+t0*.3-v0*e1,q2=b+t0*.62-v0*e2,q3=b+t0-v0*e3;
// 紙線慢慢飄動：每層的速度和方向錯開，陰影跟著走
q1.y+=sw*.004*sin(b.x*5.+t*.55);q2+=sw*vec2(.002*sin(t*.4),.0065*sin(b.x*6.5-t*.8+1.));q3+=sw*vec2(.003*sin(t*.5+2.),.009*sin(b.x*5.5+t*.95+2.4));
float a0=max(max(tx(Z,q1-d).r*.9,tx(Z,q2-d*2.6).g*.8),tx(Z,q3-d*4.4).b*.7),a1=max(tx(Z,q2-d*1.7).g*.88,tx(Z,q3-d*3.5).b*.72),a2=tx(Z,q3-d*1.9).b*.86;
vec2 w=(b-g.xy)*vec2(1.,1.5);float R=length(w),br=.88+.12*sin(t*.7),lum=g.z*(br+fl*.75),h0=exp(-R*R*26.)*lum,h1=exp(-R*R*11.)*lum,ri=exp(-pow((R-pu)*11.,2.))*fl*g.z;
vec2 to=normalize(g.xy-b+1e-4)*vec2(1.,.667)*.0085;vec3 k=vec3(.54,.57,.54);vec2 qt=b;
vec3 c=tx(L0,b).rgb*(1.-k*a0*(1.-.5*min(h0,1.)));c+=gc*(h0*.24+h1*.08);
vec4 l=tx(L1,q1);if(l.a>.5)qt=q1;float m=max(0.,1.-tx(Z,q1+to).r*1.25);c=c*(1.-l.a)+l.rgb*(1.-k*a1)+gc*l.a*(h1*.13+m*lum*exp(-R*3.8)*.42+ri*.17);
l=tx(L2,q2);if(l.a>.5)qt=q2+.31;m=max(0.,1.-tx(Z,q2+to).g*1.25);c=c*(1.-l.a)+l.rgb*(1.-k*a2)+gc*l.a*(h1*.09+m*lum*exp(-R*3.)*.34+ri*.14);
l=tx(L3,q3);if(l.a>.5)qt=q3+.63;m=max(0.,1.-tx(Z,q3+to).b*1.25);c=c*(1.-l.a)+l.rgb+gc*l.a*(h1*.04+m*lum*exp(-R*2.4)*.26+ri*.11);
c*=.93+.14*fib(qt);c+=gc*exp(-R*4.2)*(.03+.09*fl)*g.z;vec3 x=max(c-.8,0.);return min(c,.8)+.2*(1.-exp(-x*4.));}
vec2 bl(vec2 u,float r){vec2 s=vec2(0.),k=r*vec2(rs.y/rs.x,1.);for(int i=0;i<8;i++){float a=float(i)*.785;s+=texture2D(M,u+vec2(cos(a),sin(a))*k).rg;s+=texture2D(M,u+vec2(cos(a+.4),sin(a+.4))*k*.5).rg;}return s/16.;}
const vec2 LD=vec2(-.63,.77);
float ss(float a,float b,float x){return smoothstep(a,b,x);}
// 彈出來會先超過再縮回；o 越大越誇張
float bk(float x,float o){x=clamp(x,0.,1.)-1.;return 1.+(o+1.)*x*x*x+o*x*x;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float rbox(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
// 壓扁再回彈
vec2 jel(vec2 q){float j=.16*exp(-k*7.)*cos(k*30.);return q/vec2(1.+j,1.-j);}
vec3 pap(vec3 c,vec2 q){return c*(.9+.2*fib(q));}
// 放大很多倍的紙：依倍率換更細的紋理，兩層交替淡入，怎麼放大都不糊
vec3 papz(vec3 c,vec2 q,float z){float l=log2(max(z,1.)),a=exp2(floor(l));return c*(.9+.2*mix(fib(q*a),fib(q*a*2.),fract(l)));}
// 帳號被紙片遮住的程度（0 是完全遮住）
float tv=1.;
// 紙圈：hr 是洞的半徑。洞緣有厚度，靠光的一側亮、背光的一側暗
vec3 ring(vec3 col,vec2 q,float R,float hr){vec2 d=q/max(R,1.);float f=dot(d,LD),x=R/hr;vec3 c=col*(.9+.2*fib(q/hr*.3))*(1.+.05*f);
float wall=1.-smoothstep(1.045,1.052,x);c=mix(c,col*(.80-.42*f),wall);c+=vec3(1.,.86,.66)*exp(-pow((x-1.055)*70.,2.))*(.10-.10*f);c+=cB*exp(-(x-1.)*5.)*.10;return c;}
float shd(vec2 q,float hr){return smoothstep(.84,1.04,length(q-vec2(.10,-.13)*hr)/hr);}
`;
// 每個平台自己的 lay(q,sh)：q 是離中心幾像素，回傳紙片顏色與覆蓋範圍，sh 是落在封面上的影子
const end=`void main(){vec2 cn=ct/rs;vec3 li=sun(v);float sh=0.;vec4 o=lay(v*rs-ct,sh);vec3 c=o.rgb;
if(o.a>.003){float m=texture2D(M,v).g*tv,s=bl(v-vec2(.003*rs.y/rs.x,-.0035),.0028).g*tv;c*=1.-.34*s*(1.-m);c=mix(c,iB,m);}
if(o.a<.997){vec2 u=cn+(v-cn)/zA,b=cover(u,1.06);vec3 cv=sc(A0,A1,A2,A3,AS,b,mix(vec2(.5),gA.xy,.55),0.,gA,cA,0.,0.,1.)*li;
float m=texture2D(M,u).r,s=bl(u-vec2(.004*rs.y/rs.x,-.0045),.0035).r;cv*=1.-.42*s*(1.-m);cv=mix(cv,iA*(.93+.1*li),m);
vec4 w=k>0.?texture2D(UI,u):vec4(0.);cv=cv*(1.-w.a)+w.rgb;c=mix(cv*(1.-sh),c,o.a);}
gl_FragColor=vec4(c+grain()*.022,1.);}`;
const LAY={
0:`vec4 lay(vec2 q,inout float sh){return vec4(0.);}`,
// Instagram：一圈圈的紙圈像鏡筒打開，穿進光裡
1:`uniform sampler2D B0,B1,B2,B3,BS;uniform vec4 r;uniform float ro,sB,eB,fl,gw;
vec4 lay(vec2 q0,inout float sh){vec2 q=jel(q0);float R=length(q),e=1.-smoothstep(ro-1.,ro+.6,R);vec3 c=vec3(0.);if(ro<=0.)return vec4(0.);
sh=.44*(1.-smoothstep(-22.,24.,length(q-vec2(14.,-22.))-ro))+.2*(1.-smoothstep(-6.,8.,length(q-vec2(4.,-6.))-ro));if(e<=0.)return vec4(0.);
if(R>r.x)c=ring(vec3(.60,.275,.185),q,R,r.x)+vec3(1.,.8,.62)*smoothstep(ro*.985,ro,R)*(.10+.12*dot(q/R,LD));
else if(R>r.y)c=ring(vec3(.77,.40,.265),q,R,r.y)*(1.-.5*shd(q,r.x));
else if(R>r.z)c=ring(vec3(.89,.54,.365),q,R,r.z)*(1.-.45*shd(q,r.y));
else if(R>r.w)c=ring(vec3(.95,.75,.55),q,R,r.w)*(1.-.42*shd(q,r.z));
else{float a=rs.x/rs.y,k0=2./3.;vec2 kk=a<k0?vec2(a/k0,1.):vec2(1.,k0/a),w=q0/rs*kk/1.06;
// 往前衝的時候取三個遠近疊在一起，做出速度感
if(fl<.02)c=sc(B0,B1,B2,B3,BS,gB.xy+w/sB,gB.xy,eB,gB,cB,0.,0.,0.);else{for(int i=0;i<3;i++)c+=sc(B0,B1,B2,B3,BS,gB.xy+w/(sB*(1.+float(i-1)*.03*fl)),gB.xy,eB,gB,cB,fl*.8,eB*1.4,0.);c/=3.;}
c*=1.-.4*shd(q,r.w);c=mix(c,vec3(1.,.925,.785)*(.95+.1*fib(v*vec2(1.,rs.y/rs.x)*.6)),gw*(1.-smoothstep(.40,.60,R/rs.x)));}
return vec4(c,e);}`,
// LINE：彈出一個對話泡泡，裡面的聲波像在講話；聲波長高變成簾子，再從中間拉開
2:`vec4 lay(vec2 q0,inout float sh){float w0=min(rs.x,500.),pop=max(bk((k-.02)/.24,2.6),0.),Z=exp(3.4*ss(.20,.56,k)),z=w0*pop*Z;if(k<.02||pop<.02)return vec4(0.);
vec2 q=jel(q0)/z;
#define BUB(p) min(rbox(p,vec2(.40,.215),.13),max(max(rbox(p-vec2(-.215,-.235),vec2(.075,.085),.012),(p.x+.215)*.80+(-p.y-.235)*.62-.045),-(p.x+.29)))
float d=BUB(q),e=1.-smoothstep(-.8/z,.8/z,d);vec2 s0=q-vec2(.03,-.045);sh=.46*(1.-smoothstep(-.05,.055,BUB(s0)))*ss(.0,.05,k);if(e<=0.)return vec4(0.);
vec2 p=q0/w0;vec3 pg=vec3(.345,.435,.315),c=pap(pg,p*.4)*(1.+.05*exp(-dot(p,p)*3.));
c+=vec3(.95,1.,.80)*exp(-dot(p,p)*5.5)*.13*ss(.40,.66,k);
if(Z<8.)c+=vec3(.9,1.,.8)*ss(-.014/Z,0.,d)*(.05+.10*dot(normalize(q+1e-4),LD));
// 聲波：g 是中間拉開的距離，cu 是變成簾子的程度
float zb=1.+.55*ss(.18,.5,k),cu=ss(.28,.44,k),g=(.452*rs.x/(w0*1.55)+.0455)*pow(ss(.40,.78,k),1.35),sw=mix(.026,.0455,cu),sp=.088;vec2 b=q0/(w0*min(pop,1.4)*zb);
for(int L=0;L<2;L++){vec2 y=L==0?b-vec2(.020,-.030)*(.45+cu):b;float sd=y.x<0.?-1.:1.,x=abs(y.x)-g;if(x<-.05)continue;float i=floor(x/sp+.5),f=x-i*sp,id=i*sd;
float ta=.35+.65*abs(sin(k*24.+id*1.9)),hh=(i<4.5?(.052+.105*h(vec2(id,3.))*(1.-i*.10))*ta*max(bk((k-.08-i*.012)/.16,3.),0.):0.);hh=mix(hh,3.2,pow(clamp(cu*1.25-i*.02,0.,1.),2.2));
if(i>=4.5&&cu<.02)continue;float bd=rbox(vec2(f,y.y),vec2(sw,max(hh,sw)),sw),ba=1.-smoothstep(-.7/(w0*zb),.7/(w0*zb),bd);
if(hh<.004)continue;if(L==0)c*=1.-.40*(1.-smoothstep(-.030,.022,bd));
else{float r4=h(vec2(id,7.));vec3 bc=r4<.30?vec3(.965,.945,.89):r4<.52?vec3(.56,.655,.47):r4<.76?vec3(.72,.785,.62):r4<.88?vec3(.44,.54,.385):vec3(.86,.45,.335);
float nx=f/sw;bc=pap(bc,vec2(f+id*.37,y.y)*.5)*(1.-.10*nx)*(1.-.22*pow(abs(nx),6.));bc+=.12*exp(-pow((nx+.80)*7.,2.));c=mix(c,bc,ba);tv*=1.-ba;}}
return vec4(c,e);}`,
// GitHub：電路板彈出來，線路從兩邊衝到中央的節點，再鑽進節點裡
3:`vec4 lay(vec2 q0,inout float sh){float w0=min(rs.x,500.),pop=max(bk((k-.02)/.22,2.4),0.);if(k<.02||pop<.02)return vec4(0.);float zc=exp(2.1*ss(.13,.36,k)),z=w0*pop*zc;
vec2 q=jel(q0)/z;float d=rbox(q,vec2(.37),.06),e=1.-smoothstep(-.8/z,.8/z,d);sh=.5*(1.-smoothstep(-.05,.055,rbox(q-vec2(.03,-.045),vec2(.37),.06)))*ss(.0,.05,k);if(e<=0.)return vec4(0.);
float X=clamp((k-.32)/.42,0.,1.),Z=exp(3.62*(X*.45+.55*X*X*(3.-2.*X)))*(1.+.08*max(k-.8,0.)),u=w0*min(pop,1.3)*Z;vec2 p=q0/u;float R=length(p),nb=1.+.30*exp(-max(k-.29,0.)*16.)*sin(max(k-.29,0.)*46.)*step(.29,k),rn=.098*max(bk((k-.10)/.16,3.),0.)*nb;
vec3 dk=vec3(.190,.180,.165),c=pap(dk,p*.35);if(zc<7.)c+=vec3(.9,1.,.8)*ss(-.012/zc,0.,d)*(.05+.08*dot(normalize(q+1e-4),LD));
// 平行線路：用一條折線的距離場，就能得到整組等距、轉角整齊的線
for(int L=0;L<2;L++){vec2 y=L==0?p-vec2(.010,-.014):p;y=y.x>0.?-y:y;float sd=max(y.y-.27,min(y.y,(y.y+y.x+.25)*.7071)),o=clamp(floor(sd/.058+.5),-3.,3.),x=y.x,en=o==0.?-.05:-.17-abs(o)*.035,hd=mix(-1.7,en,1.-pow(1.-clamp((k-.05-abs(o)*.012)/.24,0.,1.),2.6));
float l=max(abs(sd-o*.058)-.0135,x-hd),dt=o==0.?1.:length(vec2(x-hd,sd-o*.058))-.024;float a=min(l,dt),aa=1.-smoothstep(-.7/u,.7/u,a);
if(L==0)c*=1.-.45*(1.-smoothstep(-.012,.012,a));else{float m=mod(o+3.,4.);vec3 tc=m<.5?vec3(.86,.45,.335):m<1.5?vec3(.50,.60,.42):m<2.5?vec3(.70,.77,.60):vec3(.93,.90,.83);if(o==0.)tc=vec3(.93,.90,.83);
float nx=(sd-o*.058)/.0135;tc=pap(tc,y*.45)*(1.+.10*nx*(p.x>0.?-1.:1.))*(1.-.18*pow(min(abs(nx),1.),6.));
tc+=vec3(.85,1.,.65)*exp(-pow((x-mix(-1.2,0.,ss(.17,.31,k)+o*o*.02))*13.,2.))*.55*step(.17,k)*(1.-ss(.31,.36,k));
if(dt<l)tc*=1.-.75*(1.-smoothstep(.010,.012,length(vec2(x-hd,sd-o*.058))));c=mix(c,tc,aa);}}
// 節點：兩層紙圈，洞裡是下一頁
if(rn>.004){float r1=rn*.60,r2=rn*.38;c*=1.-.5*(1.-smoothstep(rn*.90,rn*1.22,length(p-vec2(.10,-.14)*rn)));vec2 pq=p*u;vec3 n1=vec3(0.);
float px=.7/u,h2=smoothstep(r2-px,r2+px,R),h1=smoothstep(r1-px,r1+px,R);
if(h2<1.){vec2 y=q0/w0;n1=pap(vec3(.205,.195,.178),y*.4);n1+=vec3(.62,.80,.45)*exp(-dot(y,y)*6.)*.13;
// 下一頁的小方格：從中間往外一格格彈出，空出中間給帳號
vec2 g=y/.086,i=floor(g),f=(fract(g)-.5)*.086;float hs=h(i+17.),di=length(i*vec2(1.,1.)+.5),s=.031*max(bk((k-.50-di*.016)/.12,2.8),0.)*step(1.9,abs(i.y+.5));float vis=step(.44,hs);
if(s>.002&&vis>0.){float sdw=rbox(f-vec2(.006,-.008),vec2(s),.009),bb=rbox(f,vec2(s),.009);n1*=1.-.42*(1.-smoothstep(-.008,.008,sdw));float w=h(i+5.);vec3 bc=w<.36?vec3(.27,.33,.235):w<.62?vec3(.40,.49,.335):w<.84?vec3(.55,.645,.455):w<.94?vec3(.74,.80,.63):vec3(.86,.45,.335);
bc=pap(bc,y*.5+hs)*(1.+1.6*dot(f,LD));n1=mix(n1,bc,1.-smoothstep(-.7/w0,.7/w0,bb));}
n1*=1.-.45*shd(pq,r2*u);}
if(h2>0.)n1=mix(n1,ring(vec3(.86,.835,.76),pq,max(R,r2)*u,r2*u)*(1.-.48*shd(pq,r1*u)),h2);
if(h1>0.)n1=mix(n1,ring(vec3(.50,.60,.42),pq,max(R,r1)*u,r1*u)+.10*ss(rn*.96,rn,R)*(.5+dot(p/max(R,1e-4),LD)),h1);
tv*=1.-h2;
c=mix(c,n1,1.-smoothstep(-.7/u,.7/u,R-rn));}
return vec4(c,e);}`,
// Threads：紙線從外往內繞成 @，轉著衝進中間的圈；裡面還有一個小的，再穿過去
4:`
float arc(vec2 p,float r,float a0,float a1){float a=mod(atan(p.y,p.x)-a0,6.28319);if(a<a1-a0)return abs(length(p)-r);return min(length(p-r*vec2(cos(a0),sin(a0))),length(p-r*vec2(cos(a1),sin(a1))));}
// @ 的筆畫（外弧、小鉤、直線、內圈）到 p 的距離；L 是已經畫出的長度
float at(vec2 p,float L){float d=9.;if(L>0.)d=arc(p,2.1,5.236-min(L/2.1,5.404),5.236);
float l=L-11.35;if(l>0.)d=min(d,arc(p-vec2(1.55,-.35),.55,-min(l/.55,3.1416),0.));l-=1.73;if(l>0.){float y=clamp(p.y,-.35,-.35+min(l,1.30));d=min(d,length(p-vec2(1.,y)));}l=(L-12.6)*1.25;if(l>0.)d=min(d,arc(p,1.,0.,min(l,6.2831)));return d;}
vec3 strip(vec2 p,float d,float L,float wd,vec3 col,vec2 ld,float z){float x=d/wd;vec2 e=vec2(.03,0.);vec2 g=vec2(at(p+e.xy,L)-at(p-e.xy,L),at(p+e.yx,L)-at(p-e.yx,L));float f=dot(g/max(length(g),1e-3),ld);
vec3 s=papz(col,p*.16,z)*(1.+.16*f*ss(.25,1.,x));s+=.17*max(f,0.)*exp(-pow((x-.84)*8.,2.));return s;}
vec4 lay(vec2 q0,inout float sh){if(k<.02)return vec4(0.);float w0=min(rs.x,500.),pop=.55+.45*bk((k-.02)/.26,2.6),X=clamp((k-.33)/.42,0.,1.),E=X*.42+.58*X*X*(3.-2.*X),s=w0*.150*pop*exp(3.13*E)*(1.+.08*max(k-.8,0.));
float an=2.6*pow(1.-ss(.0,.36,k),1.6)-2.2*pow(X,1.5)*(1.-.25*X);vec2 p=rot(an)*jel(q0)/s;vec2 of=rot(an)*vec2(.16,-.23)*(1.-.45*E);
float L=22.6*ss(.0,1.,clamp((k-.01)/.30,0.,1.)),wd=.19,d=at(p,L),R=length(p),a=1.-smoothstep(wd-.8/s,wd+.8/s,d);sh=.46*(1.-smoothstep(wd-.10,wd+.24,at(p-of,L)));
// 內圈圍起來之後，洞裡打開成下一頁
float hole=.90*max(bk((k-.25)/.12,2.),0.),ho=k<.25?0.:1.-smoothstep(hole-.8/s,hole+.8/s,R);vec3 c=vec3(0.);
if(ho>0.){vec2 y=q0/w0;c=pap(vec3(.965,.935,.868),y*.4)*(1.+.05*exp(-dot(y,y)*4.));c*=1.-.36*(1.-smoothstep(wd-.10,wd+.24,at(p-of,30.)))*ss(.30,.40,k);
// 裡面的小 @：珊瑚色，反方向轉
float s2=.205*(.4+.6*bk((k-.30)/.16,2.2));mat2 m2=rot(-an*1.9-.5);vec2 p2=m2*p/s2,o2=m2*rot(an)*vec2(.16,-.23)*(1.-.62*E);float d2=at(p2,30.),u=s*s2;if(k>.30){c*=1.-.32*(1.-smoothstep(wd-.08,wd+.20,at(p2-o2,30.)));float a2=1.-smoothstep(wd-.8/u,wd+.8/u,d2);if(a2>0.)c=mix(c,strip(p2,d2,30.,wd,vec3(.87,.47,.35),m2*rot(an)*LD,u/(w0*.15)),a2);tv*=1.-a2;}}
if(a>0.)c=mix(c,strip(p,d,L,wd,vec3(.170,.160,.150),rot(an)*LD,s/(w0*.15)),a);tv*=1.-a;float cov=max(a,ho);return vec4(cov>0.?c:vec3(0.),cov);}`,
// Facebook：摺扇從手指的位置展開成一整圈，一層層往外開，衝進中心
5:`vec4 lay(vec2 q0,inout float sh){if(k<.02)return vec4(0.);float w0=min(rs.x,500.),X=clamp((k-.24)/.46,0.,1.),Z=exp(3.05*(X*.45+.55*X*X*(3.-2.*X))),tw=.55*k;vec2 q=jel(q0)/(w0*Z);vec4 o=vec4(0.);
for(int i=0;i<5;i++){float f=float(i),r0=i==0?.43:i==1?.335:i==2?.245:i==3?.155:.085,n=i==0?17.:i==1?15.:i==2?13.:i==3?11.:15.,dl=.022*f,r=r0*max(bk((k-.02-dl)/.22,2.4),0.);if(r<.002)continue;
float th=3.1416*min(max(bk((k-.03-dl)/.27,1.3),0.),1.);
for(int L=0;L<2;L++){vec2 p=L==0?q-vec2(.022,-.030)*(.55+r0):q;float R=length(p),a=atan(p.x,p.y)-tw*(mod(f,2.)*2.-1.)*.8;a=mod(a+3.1416,6.28319)-3.1416;
// 張開多少，摺子就跟著撐開多少
float un=(a+th)/(2.*th)*n,tr=fract(un),v0=abs(tr-.5)*2.,ed=r*(1.-.075*v0),dd=max(R-ed,th>3.13?-1.:(abs(a)-th)*R);
if(L==0){float s=1.-smoothstep(-.022,.026,dd);if(i==0)sh=.5*s;o.rgb*=1.-.42*s;}
else{float px=w0*Z,cv=1.-smoothstep(-.8/px,.8/px,dd);if(cv<=0.)continue;vec3 col=i==0?vec3(.275,.400,.525):i==1?vec3(.405,.545,.665):i==2?vec3(.665,.755,.805):i==3?vec3(.875,.475,.350):vec3(.905,.865,.785);
vec2 tg=vec2(cos(a),-sin(a));float fs=tr<.5?-1.:1.,lt=dot(tg*fs,LD),ps=length(q0)/rs.x,am=i==4?mix(1.,.72*ss(.30,.62,ps),ss(.55,.95,X)):1.;
vec3 c=papz(col,p*.55,Z)*(1.+am*(.20*lt+.035*(1.-v0)-.10*exp(-(1.-v0)*9.)));c+=am*.12*exp(-pow((tr-.5)*26.,2.));c*=1.-.16*am*exp(-R/r0*7.);
o.rgb=mix(o.rgb,c,cv);o.a=max(o.a,cv);}}}
return o;}`};
const mk=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=(f,T,U)=>{const P=gl.createProgram();gl.attachShader(P,mk(gl.VERTEX_SHADER,vs));gl.attachShader(P,mk(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));gl.useProgram(P);T.forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(P,k),i));const u={};[...U,'rs','tl','p','t','wy'].forEach(k=>u[k]=gl.getUniformLocation(P,k));return{P,u}};
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const NAMES=['A0','A1','A2','A3','AS','M','UI','B0','B1','B2','B3','BS'],UN=['iA','iB','gA','gB','cA','cB','ct','zA','k','r','ro','sB','eB','fl','gw'],PR=[];
const P=i=>PR[i]||(PR[i]=prog(base+LAY[i]+end,NAMES,UN));P(0);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
const tex=(src,px,F=gl.RGBA)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(src)gl.texImage2D(gl.TEXTURE_2D,0,F,F,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px));return x};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),N=S.length,O=()=>tex(null,[0,0,0,0]),blank=S.map(s=>tex(null,[...rgb(s.c[0]),255])),none=O(),mt=O(),ut=O();
// 每一格最多上傳一張，才不會頓
const T=S.map(()=>null),raw=S.map(()=>null),Q=[],mod=i=>((i%N)+N)%N;
self.SCENE=(v,a)=>{const i=S.findIndex(s=>s.a===v);raw[i]=a;if(T[i]==='wait')up(i)};
const get=i=>{if(T[i])return;T[i]='wait';if(raw[i])return up(i);const e=document.createElement('script');e.src='/s'+S[i].a+'.js';e.onerror=()=>{T[i]=null;me.fail&&me.fail()};document.head.append(e)};
const up=i=>{const a=T[i]={t:[null,null,null,null,null],n:0};raw[i].forEach((b,j)=>{const im=new Image();im.onload=()=>(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>Q.push([a,i,j,im]));im.src='data:image/webp;base64,'+b})};
const pump=()=>{let q;while((q=Q.shift())&&T[q[1]]!==q[0]);if(!q)return;gl.activeTexture(gl.TEXTURE0);q[0].t[q[2]]=tex(q[3],0,q[2]===0||q[2]===4?gl.RGB:gl.RGBA);if(++q[0].n===5)q[0].ok=1;me.onload()};
const set=i=>{const a=T[i];return a&&a.ok?a.t:[blank[i],none,none,none,none]};
const c3=(l,h)=>gl.uniform3fv(l,rgb(h).map(x=>x/255));
const me={dpr:1.5,onload(){},lost:()=>gl.isContextLost(), // 資源被收回到瀏覽器通知之間有空檔，這時不能再畫
pending:()=>Q.length,ready:i=>!!(T[i]&&T[i].ok),load:get,
// 先畫一個像素，讓顯示卡把這個動畫編譯好；同一格接著會重畫整個畫面，所以看不到
warm(i){const{P:p,u}=P(i);gl.useProgram(p);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,1,1);gl.uniform2f(u.rs,390,700);gl.uniform1f(u.k,.3);gl.uniform1f(u.zA,1);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST)},
// 把清單畫成一張圖，轉場時代替網頁文字，紙片的影子才會落在上面
ui(c){gl.activeTexture(gl.TEXTURE0+6);gl.bindTexture(gl.TEXTURE_2D,ut);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)},
draw(o){pump();const{W,H}=o,d=Math.min(devicePixelRatio||1,me.dpr),w=Math.round(W*d),h=Math.round(H*d),{P:pr,u}=P(o.n);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.useProgram(pr);
gl.uniform2f(u.rs,W,H);gl.uniform2f(u.tl,...o.tl);gl.uniform1f(u.t,o.t%900);gl.uniform2f(u.ct,o.ct[0],H-o.ct[1]);gl.uniform1f(u.k,o.k);gl.uniform1f(u.zA,o.zA);if(o.r){gl.uniform4f(u.r,...o.r);for(const x of['ro','sB','eB','fl','gw'])gl.uniform1f(u[x],o[x])}
[...set(0),mt,ut,...(o.n===1?set(1):[])].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});if(o.mask){gl.activeTexture(gl.TEXTURE0+5);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,o.mask)}
c3(u.iA,S[0].c[1]);c3(u.iB,o.ink);[[0,'A'],[o.n,'B']].forEach(([i,x])=>{const g=S[i].g;gl.uniform3f(u['g'+x],.5+g[0]/6.333,.5+g[1]/9.5,g[2]);c3(u['c'+x],g[3])});gl.drawArrays(gl.TRIANGLES,0,3)}};return me};
