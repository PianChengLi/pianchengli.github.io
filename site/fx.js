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
const paper=com+`uniform sampler2D A0,A1,A2,A3,AS,B0,B1,B2,B3,BS,M;uniform vec3 iA,iB,gA,gB,cA,cB;
vec4 tx(sampler2D s,vec2 q){return texture2D(s,clamp(q,.002,.998));}
float fib(vec2 q){vec2 w=q*vec2(1000.,1500.);vec2 r=vec2(w.x*.82+w.y*.57,w.y*.82-w.x*.57);return n(w*.62)*.5+n(r*vec2(.09,.8))*.3+n(r.yx*vec2(.11,.7)+9.)*.2;}
// g：光源位置（圖的座標）與強度；gc：光的顏色；fl：換頁時加強的光；pu：往外擴散的光環半徑
vec3 sc(sampler2D L0,sampler2D L1,sampler2D L2,sampler2D L3,sampler2D Z,vec2 u,float z,float e,vec3 g,vec3 gc,float fl,float pu){
// 每層離開的時間錯開，近的先走，看起來像一圈圈疊起來再打開
vec2 b=cover(u,z*1.06),ct=mix(vec2(.5),g.xy,.55),v0=b-ct,sg=vec2(sign(e)),t0=tl*.022,d=vec2(.0135,-.0115)*(1.+max(e,0.)*1.6);float a=abs(e),e1=sg.x*pow(a,1.55)*.3,e2=sg.x*pow(a,1.25)*.66,e3=sg.x*a*1.08;
vec2 q1=b+t0*.3-v0*e1,q2=b+t0*.62-v0*e2,q3=b+t0-v0*e3;
float a0=max(max(tx(Z,q1-d).r*.9,tx(Z,q2-d*2.6).g*.8),tx(Z,q3-d*4.4).b*.7),a1=max(tx(Z,q2-d*1.7).g*.88,tx(Z,q3-d*3.5).b*.72),a2=tx(Z,q3-d*1.9).b*.86;
vec2 w=(b-g.xy)*vec2(1.,1.5);float R=length(w),br=.88+.12*sin(t*.7),lum=g.z*(br+fl*.75),h0=exp(-R*R*26.)*lum,h1=exp(-R*R*11.)*lum,ri=exp(-pow((R-pu)*11.,2.))*fl*g.z;
vec2 to=normalize(g.xy-b+1e-4)*vec2(1.,.667)*.0085;vec3 k=vec3(.54,.57,.54);vec2 qt=b;
vec3 c=tx(L0,b).rgb*(1.-k*a0*(1.-.5*min(h0,1.)));c+=gc*(h0*.24+h1*.08);
vec4 l=tx(L1,q1);if(l.a>.5)qt=q1;float m=max(0.,1.-tx(Z,q1+to).r*1.25);c=c*(1.-l.a)+l.rgb*(1.-k*a1)+gc*l.a*(h1*.13+m*lum*exp(-R*3.8)*.42+ri*.17);
l=tx(L2,q2);if(l.a>.5)qt=q2+.31;m=max(0.,1.-tx(Z,q2+to).g*1.25);c=c*(1.-l.a)+l.rgb*(1.-k*a2)+gc*l.a*(h1*.09+m*lum*exp(-R*3.)*.34+ri*.14);
l=tx(L3,q3);if(l.a>.5)qt=q3+.63;m=max(0.,1.-tx(Z,q3+to).b*1.25);c=c*(1.-l.a)+l.rgb+gc*l.a*(h1*.04+m*lum*exp(-R*2.4)*.26+ri*.11);
c*=.93+.14*fib(qt);c+=gc*exp(-R*4.2)*(.03+.09*fl)*g.z;vec3 x=max(c-.8,0.);return min(c,.8)+.2*(1.-exp(-x*4.));}
vec2 bl(vec2 u,float r){vec2 s=vec2(0.),k=r*vec2(rs.y/rs.x,1.);for(int i=0;i<8;i++){float a=float(i)*.785;s+=texture2D(M,u+vec2(cos(a),sin(a))*k).rg;s+=texture2D(M,u+vec2(cos(a+.4),sin(a+.4))*k*.5).rg;}return s/16.;}
void main(){vec2 u=v,m=texture2D(M,u).rg;float e=smoothstep(0.,.62,p),sp=sin(clamp(p/.62,0.,1.)*3.1416);
vec3 a=vec3(0.);if(p<.62){float z=1.+e*e*.75;float fa=sp*.8,pa=e*1.5;if(sp<.02)a=sc(A0,A1,A2,A3,AS,u,z,e*.95,gA,cA,0.,0.);else{for(int i=0;i<3;i++){float f=1.+float(i-1)*.014*sp;a+=sc(A0,A1,A2,A3,AS,u,z*f,e*.95,gA,cA,fa,pa);}a/=3.;}}
// 下一個場景一開始各層分開，最後像紙一樣落定
float q=clamp((p-.12)/.88,0.,1.),se=pow(1.-q,2.6)*1.15-sin(q*3.1416)*pow(q,3.)*.05;vec3 b=vec3(0.);if(p>.01)b=sc(B0,B1,B2,B3,BS,u,1.+pow(1.-q,2.)*.32,se*1.12,gB,cB,sin(q*3.1416)*pow(1.-q,.5)*1.15,q*1.55);
vec3 li=sun(u);a*=li;b*=li;vec2 s=bl(u-vec2(.004*rs.y/rs.x,-.0045),.0035);float la=dot(iA,vec3(.33)),lb=dot(iB,vec3(.33));
a*=1.-.42*s.r*(1.-m.r)*la;float w=smoothstep(.03,.24,p),in1=bl(u+vec2(.006*rs.y/rs.x,-.008),.009).r;
vec3 win=b*mix(1.,mix(.42,1.,smoothstep(.25,1.,in1)),1.-smoothstep(.38,.62,p)),ink=mix(iA*(.93+.1*li),win,w),c=p<.62?mix(a,ink,m.r):b;if(p<.62&&p>.01)c+=cB*bl(u,.02).r*(1.-m.r)*w*.30*(1.-smoothstep(.4,.62,p));
c*=1.-.42*s.g*(1.-m.g)*lb;c=mix(c,iB*(.93+.1*li),m.g);gl_FragColor=vec4(c+grain()*.022,1.);}`;
const mk=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=(f,T,U)=>{const P=gl.createProgram();gl.attachShader(P,mk(gl.VERTEX_SHADER,vs));gl.attachShader(P,mk(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(P,0,'a');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));gl.useProgram(P);T.forEach((k,i)=>gl.uniform1i(gl.getUniformLocation(P,k),i));const u={};[...U,'rs','tl','p','t','wy'].forEach(k=>u[k]=gl.getUniformLocation(P,k));return{P,u}};
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const PA=prog(paper,['A0','A1','A2','A3','AS','B0','B1','B2','B3','BS','M'],['iA','iB','gA','gB','cA','cB']);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
const tex=(src,px,F=gl.RGBA)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(src)gl.texImage2D(gl.TEXTURE_2D,0,F,F,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(px));return x};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),N=S.length,O=()=>tex(null,[0,0,0,0]),blank=S.map(s=>tex(null,[...rgb(s.c[0]),255])),none=O(),mt=O();
// 只把前後三頁放進顯示記憶體，其他的先收起來；每一格最多上傳一張，滑動時才不會頓
const T=S.map(()=>null),raw=S.map(()=>null),Q=[],mod=i=>((i%N)+N)%N;
self.SCENE=(v,a)=>{const i=S.findIndex(s=>s.a===v);raw[i]=a;if(T[i]==='wait')up(i)};
const get=i=>{if(T[i])return;T[i]='wait';if(raw[i])return up(i);const e=document.createElement('script');e.src='s'+S[i].a+'.js';e.onerror=()=>{T[i]=null;me.fail&&me.fail()};document.head.append(e)};
const up=i=>{const a=T[i]={t:[null,null,null,null,null],n:0};raw[i].forEach((b,j)=>{const im=new Image();im.onload=()=>(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>Q.push([a,i,j,im]));im.src='data:image/webp;base64,'+b})};
const pump=()=>{let q;while((q=Q.shift())&&T[q[1]]!==q[0]);if(!q)return;gl.activeTexture(gl.TEXTURE0);q[0].t[q[2]]=tex(q[3],0,q[2]===0||q[2]===4?gl.RGB:gl.RGBA);if(++q[0].n===5)q[0].ok=1;me.onload()};
const set=i=>{const a=T[i];return a&&a.ok?a.t:[blank[i],none,none,none,none]};
const keep=(k,n)=>{const w=[k,n,mod(n+1),mod(k-1)];w.forEach(get);T.forEach((a,i)=>{if(a&&a!=='wait'&&!w.includes(i)){a.t.forEach(x=>x&&gl.deleteTexture(x));T[i]=null}})};
const c3=(l,h)=>gl.uniform3fv(l,rgb(h).map(x=>x/255));
const me={dpr:1.5,onload(){},pending:()=>Q.length,ready:i=>!!(T[i]&&T[i].ok),
paper(k,n,p,t,W,H,mask,tl,wy){keep(k,n);pump();const d=Math.min(devicePixelRatio||1,me.dpr),w=Math.round(W*d),h=Math.round(H*d),u=PA.u;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.useProgram(PA.P);gl.uniform2f(u.rs,W,H);gl.uniform2f(u.tl,tl[0],tl[1]);gl.uniform1f(u.p,p);gl.uniform1f(u.t,t%900);gl.uniform1f(u.wy,wy);
[...set(k),...set(n),mt].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});if(mask)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,mask);c3(u.iA,S[k].c[1]);c3(u.iB,S[n].c[1]);[[k,'A'],[n,'B']].forEach(([i,x])=>{const g=S[i].g;gl.uniform3f(u['g'+x],.5+g[0]/6.333,.5+g[1]/9.5,g[2]);c3(u['c'+x],g[3])});gl.drawArrays(gl.TRIANGLES,0,3)}};return me};
