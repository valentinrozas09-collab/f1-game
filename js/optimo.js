// Dibujar lo mismo con menos trabajo: descarte pieza por pieza, árboles lejanos precalculados y piezas fijas agrupadas.
import * as THREE from '../vendor/three.module.min.js';
import { conHojas } from './borde.js';

/** Distancia (en metros, con 60 grados de campo visual) a la que un árbol pasa de geometría a imagen, y ancho del cambio gradual. */
const CAMBIO = 135, BANDA = 14, RUIDO = 'float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
/** Distancia aparente: con teleobjetivo lo lejano se ve grande, así que cuenta como más cerca. */
const APAR = 'float apar(vec3 o){return distance(o.xz,cameraPosition.xz)*1.7320508/projectionMatrix[1][1];}';

/** Hace que la geometría detallada se disuelva a medida que aparece la imagen. */
export const conCambio = m => {
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey; m.customProgramCacheKey = () => clave() + 'cambio'; m.onBeforeCompile = q => {
    antes(q); q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nvarying float vCa;${APAR}`).replace('#include <project_vertex>', `#include <project_vertex>\nvCa=smoothstep(${(CAMBIO - BANDA).toFixed(1)},${(CAMBIO + BANDA).toFixed(1)},apar(io));if(vCa>=1.)gl_Position=vec4(2.,2.,2.,1.);`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vCa;${RUIDO}`).replace('#include <color_fragment>', 'if(vCa>0.&&ign(gl_FragCoord.xy)<vCa)discard;\n#include <color_fragment>');
  }; return m;
};

/**
 * Instancias descartadas una por una según la cámara. Las que además proyectan una sombra que puede verse van primero
 * en la lista: el paso de sombras dibuja solo ese tramo.
 */
export class Vivas {
  constructor(E, dirSol) { this.E = E; this.G = []; this.f = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.d = dirSol; this.q = Math.hypot(dirSol.x, dirSol.z) / Math.max(.12, dirSol.y); this.ps = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); }
  /** L: lista de piezas; alcance: distancia aparente máxima. */
  sumar(geo, mat, L, sombra, alcance, celda = 64) {
    if (!L.length) return; geo.computeBoundingSphere(); const n = L.length, m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color(), M = new Float32Array(n * 16), C = new Float32Array(n * 3), S = new Float32Array(n * 4), Z = new Map(), b = geo.boundingSphere; o.rotation.order = 'YXZ';
    L.forEach((q, i) => { o.position.set(q.x, q.z, -q.y); o.rotation.set(0, q.r || 0, 0); o.scale.set(q.l, q.h, q.w); o.updateMatrix(); o.matrix.toArray(M, i * 16); c.set(q.c || '#fff').toArray(C, i * 3); const e = Math.max(q.l, q.h, q.w); S.set([q.x, q.z + b.center.y * q.h, -q.y, b.radius * e * 1.08], i * 4); const k = Math.floor(q.x / celda) + ',' + Math.floor(q.y / celda); Z.has(k) ? Z.get(k).push(i) : Z.set(k, [i]); });
    const zonas = [...Z.values()].map(I => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of I) { const r = S[i * 4 + 3], x = S[i * 4], y = S[i * 4 + 1], z = S[i * 4 + 2]; x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); } return { I, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 }; });
    m.setColorAt(0, c); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = !!sombra; m.receiveShadow = true; m.customDepthMaterial = mat.userData.sombra || this.ps;
    const g = { m, M, C, S, zonas, sombra, alcance, n, ns: 0, A: new Int32Array(n), B: new Int32Array(n) }; m.onBeforeShadow = () => { m.count = g.ns; }; m.onAfterShadow = () => { m.count = g.total; }; this.E.add(m); this.G.push(g); return m;
  }
  /** Rehace las listas. cen: centro del mapa de sombras y ra: su radio; sin sombras, ra = 0. */
  mirar(cam, cen, ra) {
    cam.updateMatrixWorld(); this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = this.f.planes, e = cam.matrixWorld.elements, cx = e[12], cz = e[14], ap = 1.7320508 / cam.projectionMatrix.elements[5], D = this.d, q = this.q;
    const ve = (x, y, z, r) => { for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; } return true; };
    // la sombra cae hacia el lado contrario al sol: se prueba la esfera que contiene a la pieza y a su sombra
    const da = (x, y, z, r) => { const a = x - cen.x, b = y - cen.y, c = z - cen.z, t = a * D.x + b * D.y + c * D.z, R = ra + r; if (a * a + b * b + c * c - t * t > R * R) return false; const l = Math.min(70, r * 2.4 * q), h = Math.hypot(D.x, D.z) || 1; return ve(x - D.x / h * l / 2, y - r * .4, z - D.z / h * l / 2, r * 1.4 + l / 2); };
    for (const g of this.G) {
      const { S, A, B } = g, al = g.alcance / ap, so = g.sombra && ra; let a = 0, b = 0;
      for (const z of g.zonas) {
        const d = Math.hypot(z.x - cx, z.z - cz), v = d < al + z.r && ve(z.x, z.y, z.z, z.r), s = so && d < ra + z.r + 160 && da(z.x, z.y, z.z, z.r); if (!v && !s) continue;
        for (const i of z.I) { const k = i * 4, x = S[k], y = S[k + 1], w = S[k + 2], r = S[k + 3]; if (s && da(x, y, w, r)) { A[a++] = i; continue; } if (v && (x - cx) ** 2 + (w - cz) ** 2 < al * al && ve(x, y, w, r)) B[b++] = i; }
      }
      const X = g.m.instanceMatrix, Y = g.m.instanceColor, U = X.array, V = Y.array, poner = (i, j) => { const u = i * 16, w = j * 16; for (let k = 0; k < 16; k++) U[w + k] = g.M[u + k]; V[j * 3] = g.C[i * 3]; V[j * 3 + 1] = g.C[i * 3 + 1]; V[j * 3 + 2] = g.C[i * 3 + 2]; };
      for (let i = 0; i < a; i++) poner(A[i], i); for (let i = 0; i < b; i++) poner(B[i], a + i);
      g.ns = a; g.total = g.m.count = a + b; for (const [t, k] of [[X, 16], [Y, 3]]) { t.clearUpdateRanges(); if (g.total) { t.addUpdateRange(0, g.total * k); t.needsUpdate = true; } }
    }
  }
}

const N8 = 8, LADO = 256;
/**
 * Fotografía cada modelo de árbol desde ocho lados y guarda color y relieve (normales). F: [{ geo, palma, esc }].
 * De lejos se dibuja esa imagen con la luz real, en dos triángulos en lugar de cientos.
 */
export function fotografiar(ren, F, hojas) {
  const rt = [0, 1].map(() => new THREE.WebGLRenderTarget(LADO * N8, LADO * F.length, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })), esc = new THREE.Scene(), o = new THREE.Object3D(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400), col = new THREE.Color(), al = ren.getClearAlpha(), ac = ren.autoClear; ren.getClearColor(col); ren.setClearColor(0, 0); ren.autoClear = false;
  const marcos = F.map(({ geo }) => { const p = geo.attributes.position; let r = 0, y0 = 9, y1 = -9; for (let i = 0; i < p.count; i++) { r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } const m = .05 * (y1 - y0); return [r * 1.06, y0 - m, y1 + m]; });
  rt.forEach((t, k) => {
    ren.setRenderTarget(t); ren.clear(); F.forEach(({ geo, palma, esc: e }, fila) => {
      const base = new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), m = hojas.isTexture ? conHojas(base, { value: 0 }, 0, hojas, palma) : hojas.con(base), antes = m.onBeforeCompile, clave = m.customProgramCacheKey; m.customProgramCacheKey = () => clave() + 'foto' + k;
      m.onBeforeCompile = q => { antes(q); q.fragmentShader = q.fragmentShader.replace('#include <dithering_fragment>', k ? 'gl_FragColor=vec4(normalize(normal)*.5+.5,1.);' : 'gl_FragColor=vec4(sqrt(clamp(diffuseColor.rgb*.5,0.,1.)),1.);'); };
      const [r, y0, y1] = marcos[fila], x = new THREE.InstancedMesh(geo, m, 1); x.frustumCulled = false; esc.add(x); Object.assign(cam, { left: -r * e, right: r * e, bottom: y0 * e, top: y1 * e }); cam.position.set(0, 0, CAMBIO); cam.updateProjectionMatrix();
      for (let j = 0; j < N8; j++) { o.rotation.y = -j / N8 * Math.PI * 2; o.scale.setScalar(e); o.updateMatrix(); x.setMatrixAt(0, o.matrix); x.instanceMatrix.needsUpdate = true; t.viewport.set(j * LADO, fila * LADO, LADO, LADO); t.scissor.copy(t.viewport); t.scissorTest = true; ren.setRenderTarget(t); ren.render(esc, cam); }
      esc.remove(x); x.dispose(); m.dispose();
    });
    t.viewport.set(0, 0, t.width, t.height); t.scissorTest = false;
  });
  ren.setRenderTarget(null); ren.setClearColor(col, al); ren.autoClear = ac; return { color: rt[0].texture, relieve: rt[1].texture, filas: F.length, marcos, dispose() { rt.forEach(t => t.dispose()); } };
}

/** Árboles lejanos: un cartel por árbol, siempre de frente a la cámara. L: piezas con .fila (modelo del atlas). */
export function lejanos(E, A, L, uT, celda = 420) {
  const m = new THREE.MeshLambertMaterial({ side: 2, alphaToCoverage: true }); m.onBeforeCompile = q => {
    Object.assign(q.uniforms, { tt: uT, tc: { value: A.color }, tn: { value: A.relieve } });
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 marco;uniform float tt;varying vec2 vU;varying vec3 vD,vK;varying float vCa;${APAR}`).replace('#include <project_vertex>', `
      vec3 io=instanceMatrix[3].xyz;float es=length(instanceMatrix[1].xyz);vec2 h=cameraPosition.xz-io.xz;h/=max(length(h),.001);vD=vec3(h.x,0.,h.y);
      vec2 ej=instanceMatrix[0].xz/es;vec2 lo=vec2(h.x*ej.x+h.y*ej.y,-h.x*ej.y+h.y*ej.x);float an=fract(atan(lo.x,lo.y)/6.2831853+1.)*${N8}.;vK=vec3(mod(floor(an),${N8}.),mod(floor(an)+1.,${N8}.),fract(an));
      vU=position.xy;float y=mix(marco.y,marco.z,position.y),x=(position.x*2.-1.)*marco.x;float vi=sin(tt*1.7+io.x*.11+io.z*.13)+.5*sin(tt*3.9+io.x*.37);
      vec3 wp=io+(vec3(h.y,0.,-h.x)*x+vec3(vi*.012,0.,vi*.0072)*y*y*step(.5,position.y)+vec3(0.,y,0.))*es;vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;vU.y=(vU.y+marco.w)/${A.filas}.;
      vCa=smoothstep(${(CAMBIO - BANDA).toFixed(1)},${(CAMBIO + BANDA).toFixed(1)},apar(io));if(vCa<=0.)gl_Position=vec4(2.,2.,2.,1.);`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tc,tn;varying vec2 vU;varying vec3 vD,vK;varying float vCa;vec4 rel;${RUIDO}`).replace('#include <color_fragment>', `
      float ru=ign(gl_FragCoord.xy);if(ru>=vCa)discard;vec2 dx=dFdx(vU),dy=dFdy(vU);dx.x/=${N8}.;dy.x/=${N8}.;float gr=max(length(dx*vec2(${LADO * N8}.,${LADO * A.filas}.)),length(dy*vec2(${LADO * N8}.,${LADO * A.filas}.)));float k=.8*min(1.,14./max(gr,.001));dx*=k;dy*=k;
      vec2 u=vec2((floor((smoothstep(.3,.7,vK.z)>fract(ru*7.31)?vK.y:vK.x)+.5)+vU.x)/${N8}.,vU.y);vec4 fo=textureGrad(tc,u,dx,dy);if(fo.a<.12)discard;rel=textureGrad(tn,u,dx,dy);fo.rgb/=fo.a;diffuseColor.rgb*=fo.rgb*fo.rgb*2.;diffuseColor.a=smoothstep(.2,.6,fo.a);
      #ifdef USE_INSTANCING_COLOR
      diffuseColor.rgb*=vColor;
      #endif
      `).replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 nl=rel.xyz/max(rel.a,.01)*2.-1.;vec3 normal=normalize((viewMatrix*vec4(vec3(vD.z,0.,-vD.x)*nl.x+vec3(0.,1.,0.)*nl.y+vD*nl.z,0.)).xyz);vec3 nonPerturbedNormal=normal;');
  };
  m.customProgramCacheKey = () => 'lejanos' + A.filas; const Q = new Map(), o = new THREE.Object3D(), c = new THREE.Color(), base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); base.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); base.setIndex([0, 1, 2, 0, 2, 3]);
  for (const q of L) { const k = Math.floor(q.x / celda) + ',' + Math.floor(q.y / celda); Q.has(k) ? Q.get(k).push(q) : Q.set(k, [q]); }
  for (const G of Q.values()) {
    const g = base.clone(), f = new Float32Array(G.length * 4), x = new THREE.InstancedMesh(g, m, G.length), b = new THREE.Box3(), v = new THREE.Vector3(); let r = 0; G.forEach((q, i) => { o.position.set(q.x, q.z, -q.y); o.rotation.y = q.r || 0; o.scale.setScalar(q.h); o.updateMatrix(); x.setMatrixAt(i, o.matrix); x.setColorAt(i, c.set(q.c || '#fff')); f.set([...A.marcos[q.fila], q.fila], i * 4); b.expandByPoint(o.position); r = Math.max(r, q.h * 1.1); });
    g.setAttribute('marco', new THREE.InstancedBufferAttribute(f, 4)); b.expandByScalar(r); x.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); x.name = 'lejanos'; E.add(x);
  }
}

/** Parte un terreno grande en cuadros que comparten los mismos vértices, para dibujar solo los que se ven. */
export function enCuadros(o, nx, ny, k = 8) {
  const g = o.geometry, I = g.index.array, L = []; for (let b = 0; b < ny; b += Math.ceil(ny / k)) for (let a = 0; a < nx; a += Math.ceil(nx / k)) { const J = []; for (let j = b; j < Math.min(ny, b + Math.ceil(ny / k)); j++) for (let i = a; i < Math.min(nx, a + Math.ceil(nx / k)); i++) { const q = (j * nx + i) * 6; for (let w = 0; w < 6; w++) J.push(I[q + w]); }
    const h = new THREE.BufferGeometry(), B = new THREE.Box3(), v = new THREE.Vector3(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(J); for (const i of J) B.expandByPoint(v.fromBufferAttribute(g.attributes.position, i)); h.boundingBox = B; h.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(h, o.material); m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; L.push(m); }
  return L;
}

/** Junta en una sola pieza las mallas fijas de una misma zona y material, y congela las matrices de lo que no se mueve. */
export function congelar(E, fuera, celda = 400) {
  E.updateMatrixWorld(true); const Q = new Map(), sale = new Set();
  for (const o of E.children) {
    if (!o.isMesh || o.isInstancedMesh || fuera.has(o) || !o.visible || o.renderOrder || o.children.length || o.name || o.geometry.attributes.position.count > 8000) continue; const M = [o.material].flat(), g = o.geometry; if (M.some(m => m.transparent)) continue; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (s.radius > 260) continue;
    const base = `|${+o.castShadow}${+o.receiveShadow}|${Object.keys(g.attributes).sort()}|${Math.floor(s.center.x / celda)},${Math.floor(s.center.z / celda)}`, n = g.index ? g.index.count : g.attributes.position.count, T = Array.isArray(o.material) ? g.groups.map(q => [M[q.materialIndex], q.start, q.count]) : [[o.material, 0, n]];
    for (const [m, a, c] of T) { const k = m.uuid + base; if (!Q.has(k)) Q.set(k, { m, o, L: [] }); Q.get(k).L.push([o, a, c]); }
  }
  const usos = new Map(); for (const { L } of Q.values()) for (const [o] of L) usos.set(o, (usos.get(o) || 0) + 1);
  for (const { m, o: o0, L } of Q.values()) {
    const N = Object.keys(o0.geometry.attributes), D = Object.fromEntries(N.map(k => [k, []])), ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); let w = 0;
    for (const [o, a, c] of L) { const g = o.geometry, R = new Map(); nm.getNormalMatrix(o.matrixWorld); for (let q = a; q < a + c; q++) { const i = g.index ? g.index.getX(q) : q; let j = R.get(i); if (j === undefined) { R.set(i, j = w++); for (const k of N) { const t = g.attributes[k]; if (k === 'position') { v.fromBufferAttribute(t, i).applyMatrix4(o.matrixWorld); D[k].push(v.x, v.y, v.z); } else if (k === 'normal') { v.fromBufferAttribute(t, i).applyMatrix3(nm).normalize(); D[k].push(v.x, v.y, v.z); } else for (let e = 0; e < t.itemSize; e++) D[k].push(t.array[i * t.itemSize + e]); } } ix.push(j); } sale.add(o); }
    const g = new THREE.BufferGeometry(); for (const k of N) g.setAttribute(k, new THREE.Float32BufferAttribute(D[k], o0.geometry.attributes[k].itemSize)); g.setIndex(ix); const x = new THREE.Mesh(g, m); x.castShadow = o0.castShadow; x.receiveShadow = o0.receiveShadow; E.add(x);
  }
  for (const o of sale) E.remove(o); E.traverse(o => { if (fuera.has(o)) return; let p = o.parent; while (p && p !== E) { if (fuera.has(p)) return; p = p.parent; } if (o !== E && !o.isLight) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); return sale.size;
}

/** Reutiliza los vértices repetidos: misma forma, menos cálculo por vértice. */
export function indexar(g) {
  const N = Object.keys(g.attributes), A = N.map(k => g.attributes[k]), M = new Map(), D = N.map(() => []), ix = [], n = A[0].count; for (let i = 0; i < n; i++) { let k = ''; A.forEach(a => { for (let e = 0; e < a.itemSize; e++) k += Math.fround(a.array[i * a.itemSize + e]) + ','; }); let j = M.get(k); if (j === undefined) { M.set(k, j = M.size); A.forEach((a, q) => { for (let e = 0; e < a.itemSize; e++) D[q].push(a.array[i * a.itemSize + e]); }); } ix.push(j); }
  const o = new THREE.BufferGeometry(); N.forEach((k, q) => o.setAttribute(k, new THREE.Float32BufferAttribute(D[q], A[q].itemSize))); o.setIndex(ix); return o;
}
