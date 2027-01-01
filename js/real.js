// Photographed surroundings (a real room for light and reflections, real planks for the desk) and the gloved hand.
window.Real = (() => {
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // img/room.jpg keeps brightness as a logarithm, so the window can be far brighter than the walls
  async function room(T, ren, scene) {
    const i = await image('img/room.jpg'), w = i.width, h = i.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
    const s = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 4), lut = Float32Array.from({ length: 256 }, (_, v) => Math.max(0, 2 ** (v / 255 * 13 - 8) - .004) * .56);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = ((h - 1 - y) * w + x) * 4; d[b] = lut[s[a]]; d[b + 1] = lut[s[a + 1]]; d[b + 2] = lut[s[a + 2]]; d[b + 3] = 1; }
    const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true;
    const p = new T.PMREMGenerator(ren), old = scene.environment; scene.environment = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); if (old) old.dispose();
  }
  async function desk(T, ren, mesh) {
    const [c, n, r] = await Promise.all(['color', 'normal', 'rough'].map(k => image(`img/wood-${k}.jpg`)));
    const tex = (i, srgb) => { const t = new T.Texture(i); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.35, 2.35); t.rotation = Math.PI / 2 - .10; t.offset.set(.36, .13); t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
    mesh.material = new T.MeshStandardMaterial({ color: '#cdbfb4', map: tex(c, true), normalMap: tex(n), roughnessMap: tex(r), roughness: 1, normalScale: new T.Vector2(.55, .55), envMapIntensity: 1.1 });
  }

  // ---------- hand: capsules melted together, then skinned. The pad of the index finger is at the origin,
  // the hand lies towards +x, its back faces +y. 1 unit is about 3 cm.
  const BONES = [];
  const chain = (pts, k) => { for (let i = 0; i + 1 < pts.length; i++) BONES.push([...pts[i], ...pts[i + 1], k]); };
  chain([[.19, .205, 0, .205], [.92, .47, 0, .232], [1.72, .83, .02, .262], [3.05, 1.0, 0, .35], [5.7, .75, -.55, .55]], .10);
  [[0, 0, 1], [.14, -.06, .96], [.42, -.17, .84]].forEach(([x, y, s], i) => chain([[2.95 + x, .03 + y, -.60 - i * .56, .21 * s], [2.36 + x, .10 + y, -.62 - i * .56, .235 * s], [2.16 + x, .78 + y, -.64 - i * .57, .27 * s], [3.10 + x, 1.03 + y, -.60 - i * .56, .35 * s], [5.7, .72, -.62 - i * .12, .52]], .12));
  chain([[2.62, .10, .44, .215], [3.28, -.02, .62, .27], [4.1, .12, .62, .33], [5.2, .5, .0, .5]], .2);
  chain([[5.6, .74, -.6, .58], [9.5, .9, -.7, .82]], .3);
  const JOINTS = [[.92, .47, 0], [1.72, .83, .02], [3.05, 1, 0], [2.16, .78, -.64], [2.3, .72, -1.21], [2.58, .61, -1.78], [3.28, -.02, .62], [4.1, .12, .62]];
  const sdf = (x, y, z) => {
    let d = 9;
    for (const b of BONES) { const ux = b[4] - b[0], uy = b[5] - b[1], uz = b[6] - b[2], px = x - b[0], py = y - b[1], pz = z - b[2], t = Math.max(0, Math.min(1, (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)));
      const e = Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - b[3] - (b[7] - b[3]) * t, k = b[8], h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - h * h * k * .25; }
    return d;
  };
  function hand(T, NOISE) {
    // surface nets
    const S = .062, o = [-.12, -.42, -2.3], n = [Math.ceil(7.6 / S), Math.ceil(2.1 / S), Math.ceil(3.5 / S)], [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], at = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) { const d = sdf(o[0] + i * S, o[1] + j * S, o[2] + k * S), skip = Math.max(1, Math.floor((Math.abs(d) - .1) / S)); for (let q = 0; q < skip && i < nx; q++, i++) V[at(i, j, k)] = d > 0 ? Math.max(.001, d - q * S) : Math.min(-.001, d + q * S); }
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let c = 0, x = 0, y = 0, z = 0;
      for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { if (a >> b & 1) continue; const e = a | 1 << b, A = V[at(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], B = V[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]; if (A < 0 === B < 0) continue; const t = A / (A - B); x += (a & 1) + (b === 0 ? t : 0); y += (a >> 1 & 1) + (b === 1 ? t : 0); z += (a >> 2) + (b === 2 ? t : 0); c++; }
      if (c) { id[at(i, j, k)] = P.length / 3; P.push(o[0] + (i + x / c) * S, o[1] + (j + y / c) * S, o[2] + (k + z / c) * S); } }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[at(i, j, k)] < 0;
      if (a !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
      if (a !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
      if (a !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
    // snap to the surface and take exact normals; creases gather near the joints
    const N = new Float32Array(P.length), J = new Float32Array(P.length / 3);
    for (let v = 0; v < P.length; v += 3) { let x = P[v], y = P[v + 1], z = P[v + 2], e = .012, d = sdf(x, y, z), gx = sdf(x + e, y, z) - d, gy = sdf(x, y + e, z) - d, gz = sdf(x, y, z + e) - d, l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; P[v] -= gx * d; P[v + 1] -= gy * d; P[v + 2] -= gz * d; N[v] = gx; N[v + 1] = gy; N[v + 2] = gz; let q = 9; for (const c of JOINTS) q = Math.min(q, Math.hypot(x - c[0], y - c[1], z - c[2])); J[v / 3] = Math.exp(-((q / .42) ** 2)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('fold', new T.BufferAttribute(J, 1)); g.setIndex(I);
    const m = new T.MeshPhysicalMaterial({ color: '#17191c', roughness: .56, sheen: .35, sheenRoughness: .5, sheenColor: new T.Color('#8a94a0'), envMapIntensity: 1.0 });
    m.onBeforeCompile = s => {
      s.vertexShader = 'attribute float fold;varying float vF;varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vF=fold;');
      s.fragmentShader = 'varying float vF;varying vec3 vR;\n' + NOISE + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.22*(n3(vR*7.)-.5)+.10*(n3(vR*60.)-.5),.2,1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 wp=vR+.10*vec3(n3(vR*5.),n3(vR*5.+3.),n3(vR*5.+6.));
float wr=pow(1.-abs(2.*n3(vec3(wp.x*9.,wp.y*4.,wp.z*4.))-1.),2.)*.0075*(.10+vF)+pow(1.-abs(2.*n3(wp*vec3(3.,4.,4.)+9.)-1.),2.)*.0028+n3(vR*85.)*.0011;
normal=bump(-vViewPosition,normal,wr);`);
    };
    const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.scale.setScalar(.86); return mesh;
  }
  return { room, desk, hand };
})();
