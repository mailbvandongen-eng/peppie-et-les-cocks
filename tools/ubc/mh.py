# MakeHuman (CC0): de basisvorm en het verschil tussen gemiddeld en zwaar gewicht (man, gemiddeld/weinig spieren, jong/oud gemengd)
import numpy as np, gzip, json
D='/root/tools/homo-assets/dl-mpfb/x/data'
V=np.array([list(map(float,l.split()[1:4])) for l in open(f'{D}/3dobjs/base.obj') if l.startswith('v ')])
G=json.load(open(f'{D}/mesh_metadata/basemesh_vertex_groups.json'))
def idx(g):
    r=[]; 
    for a,b in G[g]: r+=list(range(a,b+1))
    return np.array(r)
body=idx('body')
def T(n, map_='macrodetails'):
    d=np.zeros_like(V)
    for l in gzip.open(f'{D}/targets/{map_}/{n}.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0].isdigit(): d[int(p[0])]+=list(map(float,p[1:]))
    return d
def macro(age,mus,w): return T(f'universal-male-{age}-{mus}-{w}')
avg = V + macro('young','averagemuscle','averageweight')
heavy = V + 0.5*macro('young','averagemuscle','maxweight') + 0.5*macro('young','minmuscle','maxweight')   # geen 'oud': dat geeft een bochel (Bob 30-11)
joint=lambda g: V[idx(g)].mean(0)
J={k:joint(f'joint-{k}') for k in ['l-shoulder','l-elbow','l-hand','r-shoulder','r-elbow','r-hand','ground','head','neck']}
print('hoogte', avg[body][:,1].min(), avg[body][:,1].max(), {k:v.round(2).tolist() for k,v in J.items()})
# Bob 1-12: de buik ("gewoon een half rond lichaam"): de gemeten ronde buik van MakeHuman (stomach-pregnant-incr), apart, zodat hij met het BMI mee kan
buik = avg + T('stomach-pregnant-incr', 'stomach')
np.savez('/tmp/mh/mh.npz', avg=avg[body], heavy=heavy[body], buik=buik[body], **{k.replace('-','_'):v for k,v in J.items()})
# Vrouw (Nicole, Bob 30-11: "ze ziet eruit als een bodybuilder"): van een gemiddeld gespierde naar een weinig gespierde, iets zachtere vrouw
def macroF(age,mus,w): return T(f'universal-female-{age}-{mus}-{w}')
avgF = V + macroF('young','averagemuscle','averageweight')
zachtF = V + 0.75*macroF('young','minmuscle','averageweight') + 0.25*macroF('young','minmuscle','maxweight')
np.savez('/tmp/mh/mh-vrouw.npz', avg=avgF[body], heavy=zachtF[body], **{k.replace('-','_'):v for k,v in J.items()})
print('vrouw klaar')
