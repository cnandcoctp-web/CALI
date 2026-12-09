"""Independent re-implementation of every archive equation, used to generate tests/expected.json.
Written separately from the TypeScript so a formula typo in either shows up as a test failure."""
import json, math

R = 8.314462618
F = 96485.33212
G = 6.6743e-11
K = 8.9875517923e9
C = 299792458
g = 9.81
RE = 6371.0088
OMEGA = 7.2921159e-5
d2r = math.radians

def comb(n, r): return math.comb(int(n), int(r))

cases = {
 "math-quadratic": ({"a":1,"b":-3,"c":2}, lambda a,b,c: (-b+math.sqrt(b*b-4*a*c))/(2*a)),
 "math-pythagoras": ({"a":3,"b":4}, lambda a,b: math.sqrt(a**2+b**2)),
 "math-circle-area": ({"r":2}, lambda r: math.pi*r**2),
 "math-sphere-volume": ({"r":3}, lambda r: 4/3*math.pi*r**3),
 "math-distance": ({"x1":1,"y1":2,"x2":4,"y2":6}, lambda x1,y1,x2,y2: math.sqrt((x2-x1)**2+(y2-y1)**2)),
 "math-law-cosines": ({"a":5,"b":7,"C":60}, lambda a,b,C: math.sqrt(a*a+b*b-2*a*b*math.cos(d2r(C)))),
 "math-law-sines": ({"a":10,"A":30,"B":45}, lambda a,A,B: a/math.sin(d2r(A))*math.sin(d2r(B))),
 "math-heron": ({"a":3,"b":4,"c":5}, lambda a,b,c: math.sqrt(((a+b+c)/2)*((a+b+c)/2-a)*((a+b+c)/2-b)*((a+b+c)/2-c))),
 "math-arith-sum": ({"n":10,"a":2,"d":3}, lambda n,a,d: sum(a+i*d for i in range(int(n)))),
 "math-geo-sum": ({"a":2,"r":3,"n":5}, lambda a,r,n: sum(a*r**i for i in range(int(n)))),
 "math-compound": ({"P":1000,"r":0.05,"n":12,"t":10}, lambda P,r,n,t: P*(1+r/n)**(n*t)),
 "math-ncr": ({"n":10,"r":3}, lambda n,r: comb(n,r)),
 "math-derivative": ({"a":3,"n":4,"x":2}, lambda a,n,x: a*n*x**(n-1)),
 "math-integral": ({"a":3,"n":2,"b":2}, lambda a,n,b: a*b**(n+1)/(n+1)),
 "phys-v-u-at": ({"u":5,"a":2,"t":3}, lambda u,a,t: u+a*t),
 "phys-s-ut": ({"u":2,"a":3,"t":4}, lambda u,a,t: u*t+a*t*t/2),
 "phys-v2": ({"u":3,"a":2,"s":8}, lambda u,a,s: math.sqrt(u*u+2*a*s)),
 "phys-projectile-range": ({"v":20,"theta":30}, lambda v,theta: v*v*math.sin(d2r(2*theta))/g),
 "phys-newton2": ({"m":10,"a":3}, lambda m,a: m*a),
 "phys-centripetal": ({"v":10,"r":5}, lambda v,r: v**2/r),
 "phys-ke": ({"m":2,"v":10}, lambda m,v: m*v*v/2),
 "phys-pe": ({"m":5,"h":10}, lambda m,h: m*g*h),
 "phys-work": ({"F":10,"d":5,"theta":60}, lambda F_,d,theta: F_*d*math.cos(d2r(theta))),
 "phys-pendulum": ({"L":1}, lambda L: 2*math.pi*math.sqrt(L/g)),
 "phys-wave": ({"f":440,"lambda":0.78}, lambda f,l: f*l),
 "phys-ohm": ({"V":12,"R":6}, lambda V,R_: V*V/R_),
 "phys-coulomb": ({"q1":1,"q2":2,"r":0.1}, lambda q1,q2,r: K*q1*1e-6*q2*1e-6/r**2),
 "phys-gravitation": ({"m1":5.972e24,"m2":70,"r":6.371e6}, lambda m1,m2,r: G*m1*m2/r**2),
 "phys-emc2": ({"m":0.001}, lambda m: m*C**2),
 "phys-snell": ({"n1":1,"theta1":30,"n2":1.5}, lambda n1,t1,n2: math.degrees(math.asin(n1*math.sin(d2r(t1))/n2))),
 "phys-lens": ({"f":10,"u":30}, lambda f,u: (f*u)/(u-f)),
 "chem-ideal-gas": ({"n":2,"T":300,"V":10}, lambda n,T,V: n*R*T/V),
 "chem-boyle": ({"P1":100,"V1":4,"V2":2}, lambda P1,V1,V2: P1*V1/V2),
 "chem-moles": ({"m":100,"M":40}, lambda m,M: m/M),
 "chem-percent-yield": ({"actual":8.5,"theoretical":10}, lambda a,t: 100*a/t),
 "chem-molarity": ({"n":0.5,"V":2}, lambda n,V: n/V),
 "chem-dilution": ({"M1":6,"V1":25,"V2":100}, lambda M1,V1,V2: M1*V1/V2),
 "chem-ph": ({"H":0.001}, lambda H: -math.log10(H)),
 "chem-henderson": ({"pKa":4.76,"A":0.2,"HA":0.1}, lambda pKa,A,HA: pKa+math.log10(A/HA)),
 "chem-heat": ({"m":100,"c":4.184,"dT":25}, lambda m,c,dT: m*c*dT),
 "chem-gibbs": ({"dH":-92.2,"T":298,"dS":-198.7}, lambda dH,T,dS: dH-T*dS/1000),
 "chem-half-life": ({"k":0.05}, lambda k: math.log(2)/k),
 "chem-beer-lambert": ({"eps":1500,"l":1,"c":0.0002}, lambda e,l,c: e*l*c),
 "chem-nernst": ({"E0":1.1,"n":2,"Q":10}, lambda E0,n,Q: E0 - (R*298.15/(n*F))*math.log(Q)),
 "bio-hardy-weinberg": ({"p":0.6}, lambda p: 2*p*(1-p)),
 "bio-exp-growth": ({"N0":100,"r":0.2,"t":5}, lambda N0,r,t: N0*math.e**(r*t)),
 "bio-logistic": ({"r":0.5,"N":200,"K":1000}, lambda r,N,K: r*N*(K-N)/K),
 "bio-bacterial": ({"N0":100,"t":120,"g":30}, lambda N0,t,g_: N0*2**(t//g_) if t%g_==0 else N0*2**(t/g_)),
 "bio-michaelis-menten": ({"Vmax":100,"S":5,"Km":5}, lambda V,S,Km: V/(1+Km/S)),
 "bio-magnification": ({"image":35,"actual":0.007}, lambda i,a: i/a),
 "bio-sa-v": ({"r":2}, lambda r: (4*math.pi*r**2)/(4/3*math.pi*r**3)),
 "bio-q10": ({"R1":2,"R2":4,"T1":20,"T2":30}, lambda R1,R2,T1,T2: math.exp(10/(T2-T1)*math.log(R2/R1))),
 "bio-nernst": ({"z":1,"out":5,"in":140}, lambda z,o,i: 1000*R*310.15/(z*F)*math.log(o/i)),
 "bio-cardiac-output": ({"HR":70,"SV":70}, lambda HR,SV: HR*SV/1000),
 "geo-pop-density": ({"pop":1000000,"area":500}, lambda p,a: p/a),
 "geo-cbr": ({"births":15000,"pop":1000000}, lambda b,p: 1000*b/p),
 "geo-nir": ({"cbr":20,"cdr":8}, lambda cbr,cdr: (cbr-cdr)/10),
 "geo-doubling": ({"rate":2}, lambda r: 70/r),
 "geo-dependency": ({"young":2500,"old":1500,"work":6000}, lambda y,o,w: 100*(y+o)/w),
 "geo-map-scale": ({"map":4,"denom":50000}, lambda m,d: m*d/100/1000),
 "geo-slope": ({"rise":100,"run":1000}, lambda r,u: math.degrees(math.atan2(r,u))),
 "geo-haversine": ({"lat1":51.5074,"lon1":-0.1278,"lat2":48.8566,"lon2":2.3522},
    lambda a1,o1,a2,o2: RE*math.acos(max(-1,min(1,math.sin(d2r(a1))*math.sin(d2r(a2))+math.cos(d2r(a1))*math.cos(d2r(a2))*math.cos(d2r(o2-o1)))))),
 "geo-timezone": ({"lon":-75}, lambda lon: lon/15),
 "geo-lapse": ({"T0":15,"h":3}, lambda T0,h: T0-6.5*h),
 "geo-coriolis": ({"lat":45}, lambda lat: 2*OMEGA*math.sin(d2r(lat))),
}

out = {}
for k,(inp,fn) in cases.items():
    # call with positional args in dict order
    out[k] = {"inputs": inp, "answer": fn(*inp.values())}
json.dump(out, open("tests/expected.json","w"), indent=1)
print(len(out), "cases")
for k,v_ in out.items(): print(f"{k:24s} {v_['answer']!r}")
