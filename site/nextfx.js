// 【樣品】封面列出全部平台，點下去用紙圈打開再穿進場景。改自 fx.js
// 紙雕場景：Blender 渲染的四層紙（底、近、中、上）＋一張陰影圖，每個場景一個檔案 s0.js 到 s6.js
// 層與層拉開時，陰影會跟著變長；紙纖維在著色器裡即時算，放大也不會糊
self.FX=function(cv,S){
const gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL');if(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<11)throw Error('GPU');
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
const paper=com+`uniform sampler2D A0,A1,A2,A3,AS,B0,B1,B2,B3,BS,M;uniform vec3 iA,iB,gA,gB,cA,cB;uniform vec4 r;uniform vec2 ct,sq;uniform float ro,zA,sB,eB,fl,gw;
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
// 紙圈：hr 是洞的半徑。洞緣有厚度，靠光的一側亮、背光的一側暗
vec3 ring(vec3 col,vec2 q,float R,float hr){vec2 d=q/max(R,1.);float f=dot(d,LD),x=R/hr;vec3 c=col*(.9+.2*fib(q/hr*.3))*(1.+.05*f);
float wall=1.-smoothstep(1.045,1.052,x);c=mix(c,col*(.80-.42*f),wall);c+=vec3(1.,.86,.66)*exp(-pow((x-1.055)*70.,2.))*(.10-.10*f);c+=cB*exp(-(x-1.)*5.)*.10;return c;}
float shd(vec2 q,float hr){return smoothstep(.84,1.04,length(q-vec2(.10,-.13)*hr)/hr);}
void main(){vec2 cn=ct/rs,q=(v*rs-ct)/sq;float R=length(q),ed=smoothstep(ro-1.,ro+.6,R);vec3 li=sun(v),c=vec3(0.),cv=c;
if(ed>0.){vec2 u=cn+(v-cn)/zA,b=cover(u,1.06);cv=sc(A0,A1,A2,A3,AS,b,mix(vec2(.5),gA.xy,.55),0.,gA,cA,0.,0.,1.)*li;
float m=texture2D(M,u).r,s=bl(u-vec2(.004*rs.y/rs.x,-.0045),.0035).r;cv*=1.-.42*s*(1.-m);cv=mix(cv,iA*(.93+.1*li),m);}
if(ed>=1.);
else if(R>r.x)c=ring(vec3(.60,.275,.185),q,R,r.x)+vec3(1.,.8,.62)*smoothstep(ro*.985,ro,R)*(.10+.12*dot(q/R,LD));
else if(R>r.y)c=ring(vec3(.77,.40,.265),q,R,r.y)*(1.-.5*shd(q,r.x));
else if(R>r.z)c=ring(vec3(.89,.54,.365),q,R,r.z)*(1.-.45*shd(q,r.y));
else if(R>r.w)c=ring(vec3(.95,.75,.55),q,R,r.w)*(1.-.42*shd(q,r.z));
else{float a=rs.x/rs.y,k0=2./3.;vec2 kk=a<k0?vec2(a/k0,1.):vec2(1.,k0/a),w=(v-cn)*kk/1.06;c=vec3(0.);
// 往前衝的時候取三個遠近疊在一起，做出速度感
if(fl<.02)c=sc(B0,B1,B2,B3,BS,gB.xy+w/sB,gB.xy,eB,gB,cB,0.,0.,0.);else{for(int i=0;i<3;i++)c+=sc(B0,B1,B2,B3,BS,gB.xy+w/(sB*(1.+float(i-1)*.03*fl)),gB.xy,eB,gB,cB,fl*.8,eB*1.4,0.);c/=3.;}
c*=1.-.4*shd(q,r.w);
float lr=R/rs.x;c=mix(c,vec3(1.,.925,.785)*(.95+.1*fib(v*vec2(1.,rs.y/rs.x)*.6)),gw*(1.-smoothstep(.40,.60,lr)));
float m=texture2D(M,v).g,s=bl(v-vec2(.003*rs.y/rs.x,-.0035),.0028).g;c*=1.-.34*s*(1.-m);c=mix(c,iB,m);}
gl_FragColor=vec4(mix(c,cv,ed)+grain()*.022,1.);}`;
const mk=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=(f,T,U)=>{const P=gl.createProgram();gl.attachShader(P,mk(gl.VERTEX_SHADER,vs));gl.attachShader(P,mk(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));gl.useProgram(P);T.forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(P,k),i));const u={};[...U,'rs','tl','p','t','wy'].forEach(k=>u[k]=gl.getUniformLocation(P,k));return{P,u}};
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const PA=prog(paper,['A0','A1','A2','A3','AS','B0','B1','B2','B3','BS','M'],['iA','iB','gA','gB','cA','cB','r','ct','sq','ro','zA','sB','eB','fl','gw']);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
const tex=(src,px,F=gl.RGBA)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(src)gl.texImage2D(gl.TEXTURE_2D,0,F,F,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px));return x};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),N=S.length,O=()=>tex(null,[0,0,0,0]),blank=S.map(s=>tex(null,[...rgb(s.c[0]),255])),none=O(),mt=O();
// 每一格最多上傳一張，才不會頓
const T=S.map(()=>null),raw=S.map(()=>null),Q=[],mod=i=>((i%N)+N)%N;
self.SCENE=(v,a)=>{const i=S.findIndex(s=>s.a===v);raw[i]=a;if(T[i]==='wait')up(i)};
const get=i=>{if(T[i])return;T[i]='wait';if(raw[i])return up(i);const e=document.createElement('script');e.src='s'+S[i].a+'.js';e.onerror=()=>{T[i]=null;me.fail&&me.fail()};document.head.append(e)};
const up=i=>{const a=T[i]={t:[null,null,null,null,null],n:0};raw[i].forEach((b,j)=>{const im=new Image();im.onload=()=>(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>Q.push([a,i,j,im]));im.src='data:image/webp;base64,'+b})};
const pump=()=>{let q;while((q=Q.shift())&&T[q[1]]!==q[0]);if(!q)return;gl.activeTexture(gl.TEXTURE0);q[0].t[q[2]]=tex(q[3],0,q[2]===0||q[2]===4?gl.RGB:gl.RGBA);if(++q[0].n===5)q[0].ok=1;me.onload()};
const set=i=>{const a=T[i];return a&&a.ok?a.t:[blank[i],none,none,none,none]};
const c3=(l,h)=>gl.uniform3fv(l,rgb(h).map(x=>x/255));
const me={dpr:1.5,onload(){},pending:()=>Q.length,ready:i=>!!(T[i]&&T[i].ok),load:get,
draw(o){pump();const{W,H}=o,d=Math.min(devicePixelRatio||1,me.dpr),w=Math.round(W*d),h=Math.round(H*d),u=PA.u;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.useProgram(PA.P);
gl.uniform2f(u.rs,W,H);gl.uniform2f(u.tl,...o.tl);gl.uniform1f(u.t,o.t%900);gl.uniform2f(u.ct,o.ct[0],H-o.ct[1]);gl.uniform4f(u.r,...o.r);gl.uniform2f(u.sq,...o.sq);for(const x of['ro','zA','sB','eB','fl','gw'])gl.uniform1f(u[x],o[x]);
[...set(0),...set(o.n),mt].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});if(o.mask)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,o.mask);
c3(u.iA,S[0].c[1]);c3(u.iB,o.ink);[[0,'A'],[o.n,'B']].forEach(([i,x])=>{const g=S[i].g;gl.uniform3f(u['g'+x],.5+g[0]/6.333,.5+g[1]/9.5,g[2]);c3(u['c'+x],g[3])});gl.drawArrays(gl.TRIANGLES,0,3)}};return me};
