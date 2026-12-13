# Beat original sintetizado (pop/house suave, 118 bpm) y efectos (whoosh, pop) para videos cortos.
# Uso: python3 musica_tiktok.py <segundos> <salida_musica.wav> <carpeta_sfx> [--loop]
# --loop: sin fade de entrada ni de salida, para videos en loop (close loop).
import numpy as np, soundfile as sf, sys, os
sr=48000; dur=float(sys.argv[1]); out=sys.argv[2]; sfx=sys.argv[3]
rng=np.random.default_rng(7); t=np.arange(int(sr*dur))/sr; y=np.zeros((len(t),2))
bpm=118; b=60/bpm
def note(m): return 440*2**((m-69)/12)
def add(start,sig,pan=0.0,g=1.0):
    i=int(start*sr); n=min(len(sig),len(t)-i)
    if n<=0: return
    y[i:i+n,0]+=sig[:n]*g*(1-pan); y[i:i+n,1]+=sig[:n]*g*(1+pan)
def kick():
    tt=np.arange(int(0.35*sr))/sr; f=50+90*np.exp(-tt*30)
    return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-tt*9)
def hat():
    tt=np.arange(int(0.06*sr))/sr; n=rng.standard_normal(len(tt)); n=np.diff(n,prepend=0)
    return n*np.exp(-tt*70)*0.25
def clap():
    tt=np.arange(int(0.2*sr))/sr; return rng.standard_normal(len(tt))*np.exp(-tt*25)*0.35
def chord(ms,L):
    tt=np.arange(int(L*sr))/sr; s=np.zeros_like(tt)
    for m in ms:
        f=note(m); s+=np.sign(np.sin(2*np.pi*f*tt))*0.15+np.sin(2*np.pi*f*1.003*tt)*0.5
    env=np.minimum(tt/0.01,1)*np.exp(-tt*4)
    return s*env/len(ms)
def bass(m,L):
    tt=np.arange(int(L*sr))/sr; f=note(m)
    return (np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.minimum(tt/0.005,1)*np.exp(-tt*3)
prog=[[57,60,64,67],[53,57,60,64],[48,52,55,60],[55,59,62,65]]  # Am7 F C G7
roots=[45,41,36,43]
bar=4*b; nb=int(dur/bar)+1
for k in range(nb):
    s=k*bar; ch=prog[k%4]; r=roots[k%4]
    for q in range(4):
        add(s+q*b,kick(),g=0.9)
        add(s+q*b+b/2,hat(),pan=0.3)
        if q in (1,3): add(s+q*b,clap(),g=0.6)
        add(s+q*b+b/2,chord([m+12 for m in ch],b*0.45),pan=-0.2,g=0.5)
        add(s+q*b,bass(r,b*0.9),g=0.5)
        add(s+q*b+b*0.75,bass(r+12,b*0.25),g=0.25)
if '--loop' not in sys.argv:
    fade=np.clip(t/0.4,0,1)*np.clip((dur-t)/1.5,0,1); y*=fade[:,None]
y=y/np.max(np.abs(y))*0.7
sf.write(out,y.astype(np.float32),sr)
os.makedirs(sfx,exist_ok=True)
tt=np.arange(int(0.45*sr))/sr; n=rng.standard_normal(len(tt))
from numpy.fft import rfft,irfft
w=n*np.sin(np.pi*tt/0.45)**2
# whoosh: ruido filtrado con barrido
sp=rfft(w); fr=np.fft.rfftfreq(len(w),1/sr); w=irfft(sp*np.exp(-((fr-1800)/1500)**2),len(w))
sf.write(f"{sfx}/whoosh.wav",(w/np.max(np.abs(w))*0.6).astype(np.float32),sr)
tt=np.arange(int(0.12*sr))/sr; p=np.sin(2*np.pi*(900-3000*tt)*tt)*np.exp(-tt*40)
sf.write(f"{sfx}/pop.wav",(p*0.6).astype(np.float32),sr)

# ding (notificación) y tecleo
tt=np.arange(int(0.6*sr))/sr
d=(np.sin(2*np.pi*1318.5*tt)+0.5*np.sin(2*np.pi*1975.5*tt))*np.exp(-tt*7)
d[int(0.09*sr):]+=0.8*(np.sin(2*np.pi*1760*tt)*np.exp(-tt*7))[:len(d)-int(0.09*sr)]
sf.write(f"{sfx}/ding.wav",(d/np.max(np.abs(d))*0.5).astype(np.float32),sr)
ty=np.zeros(int(0.7*sr))
for k in range(7):
    i=int(k*0.09*sr+rng.integers(0,400)); n=int(0.025*sr)
    ty[i:i+n]+=rng.standard_normal(n)*np.exp(-np.arange(n)/sr*250)*0.5
sf.write(f"{sfx}/tecleo.wav",ty.astype(np.float32),sr)
