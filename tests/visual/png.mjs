import { inflateSync } from "node:zlib";

// Decodificador PNG mínimo (8 bits, RGB/RGBA, sin entrelazado) para medir
// geometría pintada en las capturas de Playwright sin dependencias extra.
export function decodePng(buffer) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (data[12] !== 0) throw new Error("PNG entrelazado no soportado");
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (bitDepth !== 8 || !channels) {
    throw new Error(`PNG no soportado: profundidad ${bitDepth}, color ${colorType}`);
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const source = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? pixels[y * stride + x - channels] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= channels && y > 0 ? pixels[(y - 1) * stride + x - channels] : 0;
      let value = source[x];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += Math.floor((a + b) / 2);
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) throw new Error(`Filtro PNG desconocido: ${filter}`);
      pixels[y * stride + x] = value & 0xff;
    }
  }
  return {
    width,
    height,
    at(x, y) {
      const index = y * stride + x * channels;
      return [
        pixels[index],
        pixels[index + 1],
        pixels[index + 2],
        channels === 4 ? pixels[index + 3] : 255,
      ];
    },
  };
}

export function parseRgb(value) {
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) throw new Error(`Color no reconocido: ${value}`);
  return match.slice(1, 4).map(Number);
}

export function columnRange(image, rgb, tolerance = 14) {
  let min = Infinity;
  let max = -1;
  for (let x = 0; x < image.width; x++) {
    for (let y = 0; y < image.height; y++) {
      const pixel = image.at(x, y);
      const near = rgb.every((channel, index) => Math.abs(pixel[index] - channel) <= tolerance);
      if (near) {
        min = Math.min(min, x);
        max = Math.max(max, x);
        break;
      }
    }
  }
  return { min, max };
}

export function matchesColor(pixel, rgb, tolerance = 28) {
  return rgb.every(
    (channel, index) => Math.abs(pixel[index] - channel) <= tolerance,
  );
}

export function countDifferentPixels(a, b, tolerance = 2) {
  const width = Math.min(a.width, b.width);
  const height = Math.min(a.height, b.height);
  let count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pa = a.at(x, y);
      const pb = b.at(x, y);
      if (pa.some((value, index) => Math.abs(value - pb[index]) > tolerance)) {
        count += 1;
      }
    }
  }
  return count;
}
