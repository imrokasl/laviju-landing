// Reads the model files of the advent garden ("ADVM": a JSON header, then
// packed arrays; written by the Blender scripts kept outside the published
// folder). Each part comes back as a three.js geometry measured from the
// point the part hangs or turns by.

import { BufferAttribute, BufferGeometry } from '../vendor/three.module.min.js';

const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i += 1) {
  const c = i / 255;
  LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function parse(buffer) {
  const view = new DataView(buffer);
  const magic = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
  if (magic !== 'ADVM' || view.getUint32(4, true) !== 1) throw new Error('Not an advent model');
  const headBytes = view.getUint32(8, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 12, headBytes)));
  const base = 12 + headBytes;

  const parts = head.parts.map((part) => {
    const n = part.points;
    const packed = new Uint16Array(buffer, base + part.pos, n * 3);
    const position = new Float32Array(n * 3);
    for (let axis = 0; axis < 3; axis += 1) {
      const lo = part.min[axis];
      const step = (part.max[axis] - lo) / 65535;
      for (let i = axis; i < n * 3; i += 3) position[i] = lo + packed[i] * step;
    }
    const srgb = new Uint8Array(buffer, base + part.col, n * 3);
    const color = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 1) color[i] = LINEAR[srgb[i]];

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('normal', new BufferAttribute(new Int8Array(buffer, base + part.nor, n * 3), 3, true));
    geometry.setAttribute('color', new BufferAttribute(color, 3));
    geometry.setAttribute('aMat', new BufferAttribute(new Uint8Array(buffer, base + part.mat, n), 1));
    if (part.w !== undefined) {
      geometry.setAttribute('aBend', new BufferAttribute(new Uint8Array(buffer, base + part.w, n), 1, true));
    }
    const Index = part.wide ? Uint32Array : Uint16Array;
    geometry.setIndex(new BufferAttribute(new Index(buffer, base + part.idx, part.triangles * 3), 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    return {
      name: part.name,
      day: part.day,
      kind: part.kind,
      parent: part.parent,
      pivot: part.pivot,
      bends: part.w !== undefined,
      geometry,
    };
  });

  return { min: head.min, max: head.max, parts };
}

export async function loadModel(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Model ${url}: ${response.status}`);
  return parse(await response.arrayBuffer());
}
