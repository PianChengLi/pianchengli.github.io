"""把 layers/ 裡的圖調色、補邊、銳化，打包成 ../site/s<場景>.js。只處理 layers/ 裡有的場景"""
import cv2,numpy as np,base64,json,os
D=os.path.dirname(os.path.abspath(__file__))+'/'
enc=lambda a,q: base64.b64encode(cv2.imencode('.webp',a,[cv2.IMWRITE_WEBP_QUALITY,q])[1].tobytes()).decode()
def grade(f):
    g=f@np.array([.114,.587,.299],np.float32); f=g[...,None]+(f-g[...,None])*.86; return np.clip(f*np.array([.985,1.02,1.04],np.float32)*1.05,0,255)
W,H=1080,1620; tot=0
for i in range(7):
    if not os.path.exists(D+f'layers/{i}_3a.png'): continue
    L=[];sh=[]
    for k in range(4):
        a=cv2.imread(D+f'layers/{i}_{k}.png',-1); c=grade(a[:,:,:3].astype(np.float32))
        if k:
            m=(a[:,:,3]>250).astype(np.float32); num=c*m[...,None]; out=num.copy(); have=m>0
            for s in (2,6,18):
                d=cv2.GaussianBlur(m,(0,0),s); f=cv2.GaussianBlur(num,(0,0),s)/np.maximum(d,1e-4)[...,None]; z=(~have)&(d>.004); out[z]=f[z]; have|=z
            c=out
        c=cv2.resize(c,(W,H),interpolation=cv2.INTER_CUBIC); c=np.clip(c+.55*(c-cv2.GaussianBlur(c,(0,0),1.6)),0,255).astype(np.uint8)
        if k==0: L.append(enc(c,82)); continue
        al=cv2.imread(D+f'layers/{i}_{k}a.png',-1)[:,:,3]; am=cv2.resize(al,(W,H),interpolation=cv2.INTER_AREA); c[cv2.dilate(am,np.ones((7,7)))==0]=0
        L.append(enc(np.dstack([c,am]),82)); sh.append(cv2.GaussianBlur(cv2.resize(al,(480,720),interpolation=cv2.INTER_AREA),(0,0),2.1))
    L.append(enc(np.dstack([sh[2],sh[1],sh[0]]),90)); s=f'SCENE({i},{json.dumps(L)});\n'; open(D+f'../site/s{i}.js','w').write(s); tot+=len(s); print(i,len(s)//1024,end='KB ')
print(tot//1024)
