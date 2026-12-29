// Cielo, partículas y posproceso (brillo, viñeta, desenfoque de velocidad).
import * as THREE from '../vendor/three.module.min.js';

const RUIDO = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;

/** Cúpula del cielo con sol, nubes que avanzan y, de noche, estrellas. */
export function crearCielo({ arriba, horizonte, sol, noche, nubes, bajo }) {
  const u = { a: { value: arriba }, b: { value: horizonte }, s: { value: sol.clone().normalize() }, nub: { value: nubes }, t: { value: 0 }, no: { value: noche ? 1 : 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(4200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, defines: { OCT: bajo ? 3 : 5 },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.9999999;}',
    fragmentShader: `uniform vec3 a,b,s;uniform float nub,t,no;varying vec3 p;${RUIDO}
    void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(b,a,pow(clamp(h*1.5,0.,1.),.55));
      float sd=max(dot(d,s),0.);
      if(no<.5){c+=vec3(1.,.82,.55)*(pow(sd,900.)*18.+pow(sd,40.)*.28+pow(sd,6.)*.1)*(1.-nub*.8);}
      else{float q=hs(floor(d.xz/(.15+h)*190.));c+=vec3(.7,.8,1.)*step(.9975,q)*h*(1.-nub);c+=vec3(.5,.22,.42)*exp(-h*7.)*.35;}
      if(h>.015){vec2 q=d.xz/(h+.12)*1.15+vec2(t*.006,t*.002);float n=fbm(q),dn=fbm(q+s.xz*.18);float co=smoothstep(.66-nub*.42,.92-nub*.3,n);
        float lz=clamp(.75+(n-dn)*2.2,.35,1.25);vec3 cn=no>.5?mix(b,a,.3)*1.3:mix(vec3(1.05,1.03,1.),vec3(.36,.39,.43),nub*.85)*lz;c=mix(c,cn,co*smoothstep(.015,.16,h)*.92);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  m.renderOrder = 10; m.frustumCulled = false; return m;
}

/** Partículas en un solo objeto: humo, polvo, piedras, chispas y rocío. */
export function crearParticulas(N) {
  const pos = new Float32Array(N * 3), dat = new Float32Array(N * 3), col = new Float32Array(N * 3), v = new Float32Array(N * 3), vida = new Float32Array(N), dur = new Float32Array(N), tam = new Float32Array(N), cre = new Float32Array(N), op = new Float32Array(N), gr = new Float32Array(N), sum = new Float32Array(N);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { alto: { value: 600 } },
    vertexShader: 'attribute vec3 dat,col;varying vec3 vc;varying vec2 vd;uniform float alto;void main(){vc=col;vd=dat.yz;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=dat.y<=0.?0.:min(dat.x*alto*projectionMatrix[1][1]/max(-q.z,.4),alto*.9);if(dat.y<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: 'varying vec3 vc;varying vec2 vd;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float a=vd.x*smoothstep(1.,.15,r);if(a<.004)discard;gl_FragColor=vec4(vc*a*(1.+vd.y*5.),a*(1.-vd.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, mat); o.frustumCulled = false; o.renderOrder = 5; let k = 0;
  o.emitir = (x, y, z, vx, vy, vz, { t = .8, r = .8, crece = 2, a = .4, c = [1, 1, 1], g = 0, luz = 0 } = {}) => { const i = k = (k + 1) % N; pos.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); col.set(c, i * 3); vida[i] = dur[i] = t; tam[i] = r; cre[i] = crece; op[i] = a; gr[i] = g; sum[i] = luz; };
  o.mover = (dt, alto) => { mat.uniforms.alto.value = alto / 2; for (let i = 0; i < N; i++) { if (vida[i] <= 0) { dat[i * 3 + 1] = 0; continue; } vida[i] -= dt; const j = i * 3; v[j + 1] -= gr[i] * dt; pos[j] += v[j] * dt; pos[j + 1] += v[j + 1] * dt; pos[j + 2] += v[j + 2] * dt; if (!gr[i]) { const f = Math.exp(-1.6 * dt); v[j] *= f; v[j + 2] *= f; } tam[i] += cre[i] * dt; dat[j] = tam[i]; dat[j + 1] = op[i] * Math.min(1, vida[i] / dur[i] * 1.4); dat[j + 2] = sum[i]; } g.attributes.position.needsUpdate = g.attributes.dat.needsUpdate = g.attributes.col.needsUpdate = true; };
  return o;
}

/** Marcas de goma en el piso: tira circular de rectángulos. */
export function crearHuellas(N = 900) {
  const p = new Float32Array(N * 12), c = new Float32Array(N * 16), ix = []; for (let i = 0; i < N; i++) { const k = i * 4; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, forceSinglePass: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.frustumCulled = false; m.renderOrder = 1; let k = 0;
  m.sumar = (a, b, w, al, tono = .015) => { const dx = b[0] - a[0], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1, nx = -dz / h * w / 2, nz = dx / h * w / 2; p.set([a[0] + nx, a[1], a[2] + nz, a[0] - nx, a[1], a[2] - nz, b[0] + nx, b[1], b[2] + nz, b[0] - nx, b[1], b[2] - nz], k * 12); for (let q = 0; q < 4; q++) c.set([tono, tono, tono, al], k * 16 + q * 4); k = (k + 1) % N; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
  return m;
}

/** Posproceso: escena en alto rango, brillo de luces, mapeo de tonos, viñeta y desenfoque radial. */
export function crearPost(ren) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), esc = new THREE.Scene(), malla = new THREE.Mesh(tri); malla.frustumCulled = false; esc.add(malla);
  const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', op = { depthTest: false, depthWrite: false, toneMapped: false };
  const baja = new THREE.ShaderMaterial({ ...op, uniforms: { m: { value: null }, px: { value: new THREE.Vector2() }, um: { value: 0 } }, vertexShader: V, fragmentShader: 'uniform sampler2D m;uniform vec2 px;uniform float um;varying vec2 u;void main(){vec3 c=(texture2D(m,u+px*vec2(-1,-1)).rgb+texture2D(m,u+px*vec2(1,-1)).rgb+texture2D(m,u+px*vec2(-1,1)).rgb+texture2D(m,u+px).rgb)*.25;c=min(c,vec3(12.));if(um>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(um,um*2.2,l);}gl_FragColor=vec4(c,1.);}' });
  const sube = new THREE.ShaderMaterial({ ...op, uniforms: { m: { value: null }, px: { value: new THREE.Vector2() } }, blending: THREE.AdditiveBlending, transparent: true, vertexShader: V, fragmentShader: 'uniform sampler2D m;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(m,u).rgb*.25;c+=(texture2D(m,u+px*vec2(1,0)).rgb+texture2D(m,u-px*vec2(1,0)).rgb+texture2D(m,u+px*vec2(0,1)).rgb+texture2D(m,u-px*vec2(0,1)).rgb)*.125;c+=(texture2D(m,u+px).rgb+texture2D(m,u-px).rgb+texture2D(m,u+px*vec2(1,-1)).rgb+texture2D(m,u+px*vec2(-1,1)).rgb)*.0625;gl_FragColor=vec4(c,1.);}' });
  const fin = new THREE.ShaderMaterial({ ...op, toneMapped: true, uniforms: { m: { value: null }, b: { value: null }, vel: { value: 0 }, br: { value: .5 } }, vertexShader: V, fragmentShader: `uniform sampler2D m,b;uniform float vel,br;varying vec2 u;void main(){vec2 d=u-vec2(.5,.46);float r=dot(d,d);vec3 c=texture2D(m,u).rgb;
    if(vel>.01){float k=vel*smoothstep(.09,.45,r)*.032;for(int i=1;i<5;i++)c+=texture2D(m,u-d*k*float(i)).rgb;c*=.2;}
    c+=texture2D(b,u).rgb*br;c*=1.-r*.5;gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  let A = null, N = [];
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const pasar = (mat, a, limpia = true) => { malla.material = mat; ren.setRenderTarget(a); const q = ren.autoClear; ren.autoClear = limpia; ren.render(esc, cam); ren.autoClear = q; };
  return {
    medir(w, h) { if (A && A.width === (w | 0) && A.height === (h | 0)) return; this.liberar(); A = rt(w, h, { depthBuffer: true, samples: 4 }); N = [2, 4, 8, 16, 32].map(k => rt(w / k, h / k)); },
    render(E, c, vel, brillo, umbral) {
      const v = ren.getDrawingBufferSize(new THREE.Vector2()); this.medir(v.x, v.y); ren.setRenderTarget(A); ren.render(E, c);
      let s = A; N.forEach((q, i) => { baja.uniforms.m.value = s.texture; baja.uniforms.px.value.set(.5 / q.width, .5 / q.height); baja.uniforms.um.value = i ? 0 : umbral; pasar(baja, q); s = q; });
      for (let i = N.length - 1; i > 0; i--) { sube.uniforms.m.value = N[i].texture; sube.uniforms.px.value.set(1 / N[i].width, 1 / N[i].height); pasar(sube, N[i - 1], false); }
      Object.assign(fin.uniforms.m, { value: A.texture }); fin.uniforms.b.value = N[0].texture; fin.uniforms.vel.value = vel; fin.uniforms.br.value = brillo; pasar(fin, null);
    },
    liberar() { A?.dispose(); N.forEach(q => q.dispose()); A = null; N = []; },
  };
}
