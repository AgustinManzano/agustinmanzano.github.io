// Un solo enjambre para toda la página. Cada capítulo es una formación; la GPU interpola entre ellas.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const phone = innerWidth < 760;
const N = phone ? 9000 : 24000, F = 8;
const R = Math.random, TAU = Math.PI * 2;
const secs = $$('section');

/* ---------- formaciones ---------- */
const pos = Array.from({ length: F }, () => new Float32Array(N * 3));
const end = new Float32Array(N * 3), rotor = new Float32Array(N * 4), shell = new Float32Array(N), node = new Float32Array(N), rnd = new Float32Array(N * 4);
const put = (f, i, x, y, z) => { pos[f][i * 3] = x; pos[f][i * 3 + 1] = y; pos[f][i * 3 + 2] = z; };
const ball = r => { const u = R() * 2 - 1, a = R() * TAU, k = Math.sqrt(1 - u * u); return [r * k * Math.cos(a), r * u, r * k * Math.sin(a)]; };

// red de agentes: uno dirige, seis trabajan
const nodes = [[0, 0, 0, .62], [-2.1, 1.25, .3, .34], [-.2, 2.05, -.5, .34], [2, 1.35, .4, .34], [2.25, -.9, -.4, .34], [.3, -2, .5, .34], [-2.1, -1.05, -.3, .34]];
const arms = [[1.35, .95], [-1.35, .95], [1.35, -.95], [-1.35, -.95]];

function text(word) {
  const c = document.createElement('canvas'), W = c.width = 900, H = c.height = 240, g = c.getContext('2d');
  g.font = '900 190px Anybody, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const k = Math.min(1, 860 / g.measureText(word).width); g.setTransform(k, 0, 0, k, W / 2, H / 2); g.fillText(word, 0, 0);
  const d = g.getImageData(0, 0, W, H).data, pts = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
  return pts.length ? pts : [[W / 2, H / 2]];
}

function build() {
  const letters = text('Hablemos');
  for (let i = 0; i < N; i++) {
    const t = R();
    rnd.set([R(), R(), R(), R()], i * 4);
    put(0, i, R(), R() * 2 - 1, R() * 2 - 1); // la bandada se calcula en el shader

    // 1 red
    let n = R() < .3 ? 0 : 1 + (R() * 6 | 0), p, q;
    if (t < .62) { const A = nodes[n]; p = ball(A[3]); p = [p[0] + A[0], p[1] + A[1], p[2] + A[2]]; q = p; }
    else {
      n = 1 + (R() * 6 | 0); const a = nodes[0], b = nodes[n], j = () => (R() - .5) * .035;
      p = [a[0] + j(), a[1] + j(), a[2] + j()]; q = [b[0] + j(), b[1] + j(), b[2] + j()];
      if (R() < .22) { const e = nodes[n % 6 + 1]; p = [b[0], b[1], b[2]]; q = [e[0], e[1], e[2]]; }
    }
    put(1, i, ...p); end.set(q, i * 3); node[i] = n;

    // 2 caos: planillas volando
    const s = i % 26, ca = Math.cos(s * 2.4), sa = Math.sin(s * 2.4), u = (R() - .5) * 1.5, v = (Math.round(R() * 9) / 9 - .5) * 1.05;
    const cx = Math.sin(s * 7.1) * 2.6, cy = Math.sin(s * 3.7 + 1) * 1.9, cz = Math.cos(s * 5.3) * 1.5, tl = s * 1.3;
    put(2, i, cx + u * ca - v * sa * Math.cos(tl), cy + u * sa + v * ca * Math.cos(tl), cz + v * Math.sin(tl));

    // 3 orden: barras en perspectiva
    const bx = i % 7, h = [.9, 1.5, 1.25, 2.2, 2.8, 2.5, 3.9][bx], w = .33, face = R(), g9 = v => Math.round(v * 9) / 9;
    let X = (g9(R()) - .5) * 2 * w, Y = Math.round(R() * h / .075) * .075, Z = (g9(R()) - .5) * 2 * w;
    if (face < .14) Y = h; else if (face < .57) X = X > 0 ? w : -w; else Z = Z > 0 ? w : -w;
    put(3, i, (bx - 3) * .9 + X, Y - 1.9, Z);

    // 4 dron
    const k = R(), a4 = arms[i % 4];
    if (k < .24) { const b = ball(1), sq = x => Math.sign(x) * Math.pow(Math.abs(x), .55); put(4, i, sq(b[0]) * .62, sq(b[1]) * .22, sq(b[2]) * .42); }
    else if (k < .42) { const m = R(), g = R() * TAU; put(4, i, a4[0] * m, .05 + Math.sin(g) * .055, a4[1] * m + Math.cos(g) * .055); }
    else if (k < .52) { const g = R() * TAU; put(4, i, a4[0] + Math.cos(g) * .12, .02 + R() * .22, a4[1] + Math.sin(g) * .12); }
    else if (k < .88) { const r = .1 + R() * .72, bl = (R() * 2 | 0) * Math.PI + (R() - .5) * .22; put(4, i, Math.cos(bl) * r, .29, Math.sin(bl) * r); rotor.set([a4[0], a4[1], i % 4 === 0 || i % 4 === 3 ? 1 : -1, 1], i * 4); }
    else if (k < .94) { const g = R() * TAU; put(4, i, a4[0] + Math.cos(g) * .82, .29, a4[1] + Math.sin(g) * .82); }
    else { const side = R() < .5 ? 1 : -1; if (R() < .6) put(4, i, (R() - .5) * 1.5, -.5, side * .42); else put(4, i, R() < .5 ? .4 : -.4, -.2 - R() * .3, side * (.3 + R() * .1)); }

    // 5 robot esférico: cáscara que rueda, péndulo que cuelga
    if (R() < .74) {
      const g = R() * TAU, r = 1.75; let b;
      if (R() < .6) { const m = (R() * 8 | 0) / 8 * Math.PI; b = [r * Math.sin(g) * Math.cos(m), r * Math.cos(g), r * Math.sin(g) * Math.sin(m)]; }
      else { const la = ((R() * 5 | 0) - 2) * .5; b = [r * Math.cos(la) * Math.cos(g), r * Math.sin(la), r * Math.cos(la) * Math.sin(g)]; }
      put(5, i, b[0], b[2], b[1]); shell[i] = 1;
    } else {
      shell[i] = 2;
      if (R() < .72) { const b = ball(.46 * Math.cbrt(R())); put(5, i, b[0], b[1] - .92, b[2]); }
      else if (R() < .5) put(5, i, (R() - .5) * .05, -R() * .7, (R() - .5) * .05);
      else put(5, i, (R() - .5) * .07, (R() - .5) * .07, (R() - .5) * 3.4);
    }

    // 6 terreno
    put(6, i, (R() - .5) * 17, 0, (R() - .5) * 9);

    // 7 palabra
    const L = letters[R() * letters.length | 0]; put(7, i, (L[0] - 450) / 116 + (R() - .5) * .02, (120 - L[1]) / 116 + (R() - .5) * .02, (R() - .5) * .22);
  }
}

/* ---------- demo de orquestación ---------- */
const lit = new Float32Array(7), goal = new Float32Array(7);
const ORD = [
  ['¿Por qué bajaron las ventas?', ['Lee los datos', 'Compara los meses', 'Busca la causa', 'Te lo explica'], [1, 3, 5, 0]],
  ['Contestá los mensajes del finde', ['Lee cada mensaje', 'Separa lo urgente', 'Responde', 'Te avisa qué quedó'], [2, 6, 4, 0]],
  ['Encontrá a una persona en esta zona', ['Divide la zona', 'Reparte los robots', 'Mira y confirma', 'Marca dónde está'], [0, 2, 5, 3]]];
let run = 0, burst = () => {};
const ol = $('#steps'), box = $('#orders');
box.innerHTML = ORD.map((o, i) => `<button id="o${i}" aria-pressed="false">${o[0]}</button>`).join('');
const show = (k, idle) => {
  const id = ++run, [, st, who] = ORD[k];
  [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', i === k && !idle));
  ol.innerHTML = st.map(s => `<li>${s}</li>`).join(''); goal.fill(0);
  if (idle) return;
  burst();
  st.forEach((_, j) => setTimeout(() => {
    if (id !== run) return;
    ol.children[j].classList.add('on'); goal.fill(0); goal[who[j]] = 1;
    if (j === 3) setTimeout(() => { if (id === run) goal.fill(.55); }, 1100);
  }, calm ? 0 : 350 + j * 950));
};
[...box.children].forEach((b, i) => { b.onclick = () => show(i); }); show(0, true);

/* ---------- escena ---------- */
let gl = null;
try { gl = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('#c').remove(); }
const col = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ease = t => t * t * (3 - 2 * t), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;
const look = secs.map(s => ({ f: +s.dataset.f, bg: col(s.dataset.bg), c: col(s.dataset.c), a: col(s.dataset.a), t: s.dataset.t }));

const VS = `
attribute vec3 p1,p2,p3,p4,p5,p6,p7,aE; attribute vec4 aR,aN; attribute float aS,aO;
uniform float uS,uT,uPx,uAmp,uKt; uniform vec3 uM,uK; uniform vec2 uLook; uniform float uOn[7];
varying float vA; varying float vD;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 flow(vec3 p,float t){return vec3(sin(p.y*1.3+t)+cos(p.z*1.7-t*.7),sin(p.z*1.1+t*.8)+cos(p.x*1.5+t*.5),sin(p.x*1.4-t*.6)+cos(p.y*1.2+t));}
vec3 flock(float t){ // bandada: cintas que se cruzan
  float g=floor(aN.w*5.),u=position.x*6.2831+t*(.22+g*.025)+g*1.3,th=.16+.5*pow(.5+.5*sin(u*2.+t*.5+g),2.);
  vec3 c=vec3(sin(u+g)*4.1,sin(u*2.+g*1.7+t*.13)*1.35+cos(u+g*2.)*.7,cos(u*1.5+g)*2.);
  return c+position.yzy*vec3(1.,1.,-.7)*th*(.35+aN.x)+.13*flow(c*1.3,t);
}
vec3 shape(int k,float t){
  if(k==0)return flock(t);
  if(k==1){float m=fract(aN.x+t*(.12+.1*aN.y));vec3 q=mix(p1,aE,m);q.xz*=rot(t*.12+uLook.x*.5);q.yz*=rot(uLook.y*.3);return q;}
  if(k==2){vec3 q=p2+.12*flow(p2,t*1.2);q.xz*=rot(t*.16);return q;}
  if(k==3){vec3 q=p3;q.y=-1.9+(q.y+1.9)*(.93+.07*sin(t*1.3+floor(q.x*1.11+4.)));q.xz*=rot(-.6+uLook.x*.4);q.yz*=rot(-.3);return q;}
  if(k==4){vec3 q=p4;if(aR.w>.5){q.xz*=rot(t*aR.z*17.);q.xz+=aR.xy;}
    q*=1.32;q.xy*=rot(-uLook.x*.35+.05*sin(t*.9));q.yz*=rot(-.42-uLook.y*.3+.05*cos(t*.7));q.xz*=rot(.5+t*.12);q.y+=.16*sin(t*1.1);return q;}
  if(k==5){vec3 q=p5;float r=sin(t*.55)*1.5;if(aS<1.5)q.xy*=rot(r*.95);else q.xy*=rot(-cos(t*.55)*.5);q.yz*=rot(-.22);q.xz*=rot(.5+uLook.x*.3);q.x+=r*.8;return q*1.06;}
  if(k==6){vec3 q=p6;q.y=.5*sin(q.x*.55+t*.5)+.42*cos(q.z*.8+q.x*.3-t*.4)+.12*sin(q.x*2.1+t);q.yz*=rot(-.42);q.y+=1.1;return q;}
  vec3 q=p7;q.z+=.18*sin(q.x*1.2+t*1.2);q.xz*=rot(uLook.x*.25);return q;
}
void main(){
  float s=clamp(uS,0.,7.),i=floor(min(s,6.999)),f=s-i,d=aN.y*.42; f=smoothstep(0.,1.,clamp((f-d)/.58,0.,1.));
  vec3 a=vec3(0.),b=vec3(0.); int I=int(i+.5);
  for(int k=0;k<8;k++){ if(k==I&&f<1.)a=shape(k,uT); if(k==I+1&&f>0.)b=shape(k,uT); }
  vec3 p=mix(a,b,f)+sin(3.14159*f)*uAmp*(.75*flow(a*.6+b*.3,uT*.6+aN.z*2.)+vec3(0.,0.,1.2*(aN.z-.5)));
  vec4 w=modelMatrix*vec4(p,1.);
  vec2 dm=w.xy-uM.xy; float m=exp(-dot(dm,dm)*1.6)*uM.z; w.xy+=normalize(dm+1e-4)*m*.75; w.z+=m*.9;
  float kd=length(w.xy-uK.xy)-uKt*7.,wave=exp(-kd*kd*3.)*exp(-uKt*1.7); w.xyz+=vec3(normalize(w.xy-uK.xy+1e-4),.8)*wave*.85;
  float on=0.; for(int k=0;k<7;k++) if(abs(aO-float(k))<.5) on=uOn[k];
  float g=1.-smoothstep(0.,.35,abs(s-1.));
  vA=max(step(.86,aN.w)*(1.-g),max(on*g,clamp(m*1.4+wave*2.,0.,1.)));
  if(s>4.6&&s<5.6&&aS>1.5) vA=1.;
  if(s>3.6&&s<4.4&&aR.w>.5) vA=1.;
  vec4 v=viewMatrix*w; vD=clamp((-v.z-5.)/8.,0.,1.);
  gl_PointSize=uPx*(.55+aN.z*.75+on*g*.5+wave)*(1.15-.45*vD)*9./-v.z; gl_Position=projectionMatrix*v;
}`;
const FS = `uniform vec3 uC,uA,uB;varying float vA;varying float vD;
void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;gl_FragColor=vec4(mix(mix(uC,uA,vA),uB,vD*.42),1.);}`;

let U, cam, mesh, start = performance.now(), last = start, S = 0, dpr = Math.min(devicePixelRatio || 1, phone ? 1.6 : 2), slow = 0;
const M = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 }, scene = gl && new THREE.Scene();
function size() { gl.setPixelRatio(dpr); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); U.uPx.value = dpr * (phone ? 2.5 : 3.1) * Math.min(1.25, innerHeight / 850); }
const toWorld = (x, y) => { const h = Math.tan(cam.fov * Math.PI / 360) * cam.position.z; return [(x / innerWidth * 2 - 1) * h * cam.aspect, -(y / innerHeight * 2 - 1) * h]; };

function init() {
  build();
  const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k));
  at('position', pos[0], 3); for (let k = 1; k < F; k++) at('p' + k, pos[k], 3);
  at('aE', end, 3); at('aR', rotor, 4); at('aN', rnd, 4); at('aS', shell, 1); at('aO', node, 1);
  const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  U = { uS: { value: 0 }, uT: { value: 0 }, uPx: { value: 3 }, uAmp: { value: calm ? 0 : 1 }, uKt: { value: 9 }, uM: v3(), uK: v3(), uLook: { value: new THREE.Vector2() }, uOn: { value: lit }, uC: v3(1, 1, 1), uA: v3(1, 1, 0), uB: v3() };
  mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS })); mesh.frustumCulled = false;
  scene.add(mesh); cam = new THREE.PerspectiveCamera(40, 1, .1, 60); cam.position.z = 9.6; size(); addEventListener('resize', size);
  // dedo: los eventos touch siguen llegando aunque la página esté scrolleando (los pointer se cancelan)
  const finger = e => { const t = e.touches[0]; if (!t) return; M.tx = t.clientX; M.ty = t.clientY; if (e.type === 'touchstart') { M.x = M.tx; M.y = M.ty; } M.ton = 1.35; };
  addEventListener('touchstart', finger, { passive: true }); addEventListener('touchmove', finger, { passive: true });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { if (!e.touches.length) M.ton = 0; }, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; M.tx = e.clientX; M.ty = e.clientY; M.ton = 1; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { M.ton = 0; });
  let kick = 9;
  burst = (x, y) => { const w = x == null ? [mesh.position.x, mesh.position.y] : toWorld(x, y); U.uK.value.set(w[0], w[1], 0); kick = calm ? 9 : 0; };
  addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) burst(e.clientX, e.clientY); });
  M.x = M.tx = innerWidth / 2; M.y = M.ty = innerHeight / 2;
  const offs = [[0, .7], [2.35, .95], [2.7, 1.05], [2.0, 1.25], [1.7, .75], [2.15, .6], [0, .3], [0, .5]], scl = [1, .84, .56, .84, 1, 1, 1, .95], tallY = [1.55, 2.35, 2.3, 1.75, 1.55, 1.75, 1.55, 1.55], tallS = [.6, .36, .3, .42, .5, .5, .8, .4];
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    // baja la resolución si el equipo no llega
    if (dt > .028) slow++; else slow = Math.max(0, slow - .5);
    if (slow > 50 && dpr > 1) { dpr = Math.max(1, dpr - .35); slow = 0; size(); }
    U.uT.value = calm ? 4 : (now - start) / 1000; kick += dt; U.uKt.value = kick;
    const f = paint(); S += (f - S) * (calm ? 1 : 1 - Math.exp(-dt * 7)); U.uS.value = S;
    M.x += (M.tx - M.x) * .12; M.y += (M.ty - M.y) * .12; M.on += (M.ton - M.on) * .08;
    const w = toWorld(M.x, M.y); U.uM.value.set(w[0], w[1], calm ? 0 : M.on); U.uLook.value.set(M.x / innerWidth * 2 - 1, M.y / innerHeight * 2 - 1);
    for (let k = 0; k < 7; k++) lit[k] += (goal[k] - lit[k]) * .1;
    const i = Math.min(6, S | 0), t = ease(S - i), tall = cam.aspect < .9, lerp = (a, b) => a + (b - a) * t;
    const z = tall ? lerp(tallS[i], tallS[i + 1]) : lerp(scl[i], scl[i + 1]) * Math.min(1, .45 + cam.aspect * .33);
    mesh.position.set(tall ? 0 : lerp(offs[i][0], offs[i + 1][0]) * Math.min(1, cam.aspect / 1.7), tall ? lerp(tallY[i], tallY[i + 1]) : lerp(offs[i][1], offs[i + 1][1]), 0); mesh.scale.setScalar(z);
    gl.render(scene, cam); requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick); document.documentElement.dataset.ready = 1;
}

/* ---------- scroll: capítulo, color y ancho de letra ---------- */
let W = 80, lastY = scrollY;
function paint() {
  const vh = innerHeight, top = secs.map(s => s.getBoundingClientRect().top); let i = 0;
  for (let k = 0; k < secs.length; k++) if (top[k] < vh * .98) i = k;
  // el cambio ocurre mientras el capítulo nuevo entra en pantalla
  const t = i ? clamp((vh * .98 - top[i]) / (vh * .86)) : 0, a = look[Math.max(0, i - 1)], b = look[i], e = i ? ease(clamp((t - .3) / .4)) : 1;
  const bg = mix(a.bg, b.bg, e); document.documentElement.style.setProperty('--bg', css(bg));
  $('#top').style.color = (e > .5 ? b : a).t;
  if (U) { U.uC.value.fromArray(mix(a.c, b.c, e)); U.uA.value.fromArray(mix(a.a, b.a, e)); U.uB.value.fromArray(bg); }
  secs.forEach((s, k) => { const o = k === i ? (i ? clamp((t - .5) / .3) : 1) : k === i - 1 ? 1 - clamp(t / .4) : 0, p = s.querySelector('.pin'); p.style.opacity = o; p.style.visibility = o < .02 ? 'hidden' : 'visible'; });
  const v = Math.min(90, Math.abs(scrollY - lastY)); lastY = scrollY; W += ((calm ? 100 : 86 + v * (phone ? .22 : .55)) - W) * .09; document.documentElement.style.setProperty('--w', W.toFixed(1));
  return i ? a.f + (b.f - a.f) * t : b.f;
}
if (gl) { let went = 0; const go = () => { if (!went++) init(); }; document.fonts.load('900 190px Anybody').then(go, go); setTimeout(go, 2500); }
else { const loop = () => { paint(); requestAnimationFrame(loop); }; loop(); }
}
