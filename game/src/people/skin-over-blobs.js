// Pulls one smooth skin over a heap of round blobs, with colours and bone weights, so that an animal looks modelled, not stacked.
import * as THREE from 'three';

// blobs: { bone, at:[x,y,z], size:[rx,ry,rz] } or { bone, from, to, thick:[a,b] }, each with color, melt (how softly it joins), cloth (0 fur, 1 knit)
export function skinOverBlobs(blobs, { cell = 0.022, paint = null } = {}) {
  const parts = blobs.map(prepare);
  const box = parts.reduce((b, p) => b.union(p.box), new THREE.Box3()).expandByScalar(cell * 2.5);
  const nx = Math.ceil((box.max.x - box.min.x) / cell) + 1;
  const ny = Math.ceil((box.max.y - box.min.y) / cell) + 1;
  const nz = Math.ceil((box.max.z - box.min.z) / cell) + 1;
  const field = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let h = 0; h < nx; h++, i++) {
        field[i] = distance(parts, box.min.x + h * cell, box.min.y + j * cell, box.min.z + k * cell);
      }
    }
  }
  return netOverField(field, nx, ny, nz, box.min, cell, parts, paint);
}

function prepare(blob) {
  const color = new THREE.Color(blob.color ?? '#888888');
  const part = { ...blob, rgb: [color.r, color.g, color.b], melt: blob.melt ?? 0.05, cloth: blob.cloth ?? 0, box: new THREE.Box3() };
  if (blob.at) {
    const [x, y, z] = blob.at;
    const far = Math.max(...blob.size);
    part.box.set(new THREE.Vector3(x - far, y - far, z - far), new THREE.Vector3(x + far, y + far, z + far));
    part.cos = Math.cos(blob.tilt ?? 0);
    part.sin = Math.sin(blob.tilt ?? 0);
    part.cosR = Math.cos(blob.roll ?? 0);
    part.sinR = Math.sin(blob.roll ?? 0);
  } else {
    const far = Math.max(...blob.thick);
    part.box.expandByPoint(new THREE.Vector3(...blob.from)).expandByPoint(new THREE.Vector3(...blob.to)).expandByScalar(far);
  }
  return part;
}

function near(p, x, y, z) {
  if (p.at) {
    let dx = x - p.at[0];
    let dy = y - p.at[1];
    let dz = z - p.at[2];
    if (p.sin !== 0) { const t = dy * p.cos + dz * p.sin; dz = dz * p.cos - dy * p.sin; dy = t; }
    if (p.sinR !== 0) { const t = dx * p.cosR + dy * p.sinR; dy = dy * p.cosR - dx * p.sinR; dx = t; }
    const ax = dx / p.size[0];
    const ay = dy / p.size[1];
    const az = dz / p.size[2];
    const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    const bx = ax / p.size[0];
    const by = ay / p.size[1];
    const bz = az / p.size[2];
    const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
    return k1 < 1e-6 ? -Math.min(...p.size) : k0 * (k0 - 1) / k1;
  }
  const [x0, y0, z0] = p.from;
  const ex = p.to[0] - x0;
  const ey = p.to[1] - y0;
  const ez = p.to[2] - z0;
  const t = Math.max(0, Math.min(1, ((x - x0) * ex + (y - y0) * ey + (z - z0) * ez) / (ex * ex + ey * ey + ez * ez)));
  const dx = x - x0 - ex * t;
  const dy = y - y0 - ey * t;
  const dz = z - z0 - ez * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.thick[0] + (p.thick[1] - p.thick[0]) * t);
}

function distance(parts, x, y, z) {
  let d = 1;
  for (const p of parts) {
    const e = near(p, x, y, z);
    if (p.cut) { d = Math.max(d, -e); continue; }
    const k = p.melt;
    const h = Math.max(0, k - Math.abs(d - e)) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
}

function netOverField(field, nx, ny, nz, low, cell, parts, paint) {
  const index = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const step = [1, nx, nx * ny];
  const corners = [];
  for (let c = 0; c < 8; c++) corners.push((c & 1) * step[0] + ((c >> 1) & 1) * step[1] + ((c >> 2) & 1) * step[2]);
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let h = 0; h < nx - 1; h++) {
        const i = h + j * step[1] + k * step[2];
        let mask = 0;
        for (let c = 0; c < 8; c++) if (field[i + corners[c]] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255) continue;
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let n = 0;
        for (const [a, b] of EDGES) {
          if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
          const fa = field[i + corners[a]];
          const t = fa / (fa - field[i + corners[b]]);
          sx += (a & 1) + ((b & 1) - (a & 1)) * t;
          sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
          n++;
        }
        index[i] = positions.length / 3;
        positions.push(low.x + (h + sx / n) * cell, low.y + (j + sy / n) * cell, low.z + (k + sz / n) * cell);
      }
    }
  }
  const faces = [];
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let h = 1; h < nx - 1; h++) {
        const i = h + j * step[1] + k * step[2];
        const inside = field[i] < 0;
        for (let axis = 0; axis < 3; axis++) {
          if (inside === field[i + step[axis]] < 0) continue;
          const u = step[(axis + 1) % 3];
          const v = step[(axis + 2) % 3];
          const a = index[i];
          const b = index[i - u];
          const c = index[i - u - v];
          const d = index[i - v];
          if (inside) faces.push(a, b, c, a, c, d); else faces.push(a, c, b, a, d, c);
        }
      }
    }
  }
  return dress(positions, faces, parts, paint);
}

function dress(positions, faces, parts, paint) {
  const count = positions.length / 3;
  const normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cloth = new Float32Array(count);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  const e = 0.006;
  const solid = parts.filter((p) => !p.cut);
  const bones = 1 + Math.max(...solid.map((p) => p.bone ?? 0));
  const pull = new Float32Array(bones);
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    let gx = distance(parts, x + e, y, z) - distance(parts, x - e, y, z);
    let gy = distance(parts, x, y + e, z) - distance(parts, x, y - e, z);
    let gz = distance(parts, x, y, z + e) - distance(parts, x, y, z - e);
    const g = Math.hypot(gx, gy, gz) || 1;
    gx /= g; gy /= g; gz /= g;
    normals.set([gx, gy, gz], i * 3);
    pull.fill(0);
    let r = 0;
    let gr = 0;
    let b = 0;
    let knit = 0;
    let weight = 0;
    const away = solid.map((p) => near(p, x, y, z));
    const closest = Math.min(...away);
    solid.forEach((p, n) => {
      const beyond = away[n] - closest;
      const tint = Math.exp(-beyond / (p.edge ?? 0.008));
      r += p.rgb[0] * tint; gr += p.rgb[1] * tint; b += p.rgb[2] * tint; knit += p.cloth * tint;
      weight += tint;
      pull[p.bone ?? 0] += Math.max(0, 1 - beyond / 0.075) ** 2;
    });
    let rgb = [r / weight, gr / weight, b / weight];
    cloth[i] = knit / weight;
    if (paint) rgb = paint(x, y, z, rgb, cloth[i]) ?? rgb;
    colors.set(rgb, i * 3);
    let total = 0;
    for (let s = 0; s < 4; s++) {
      let most = 0;
      for (let n = 1; n < bones; n++) if (pull[n] > pull[most]) most = n;
      skinIndex[i * 4 + s] = most;
      skinWeight[i * 4 + s] = pull[most];
      total += pull[most];
      pull[most] = 0;
    }
    for (let s = 0; s < 4; s++) skinWeight[i * 4 + s] /= total;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('cloth', new THREE.BufferAttribute(cloth, 1));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  geometry.setIndex(faces);
  return geometry;
}
