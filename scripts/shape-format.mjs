// Shared validation for shape packs. A shape pack is the format the app's
// `opmio_model::shape_packs::install_pack` reads: one outline per shape as SVG
// path strings in the shape's own 0..w × 0..h box, plus an optional text
// rectangle in 0..1 fractions. This module adds the market's metadata layer
// (category, keywords, author, license) and checks both.

export const PACK_ID = /^[a-z0-9][a-z0-9-]*$/;
export const SHAPE_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
export const KEYWORD_MAX = 40;
export const SHAPE_LIMITS = { minW: 16, maxW: 1200, minH: 16, maxH: 1200, maxPaths: 24, maxShapes: 64 };

const ARG_COUNT = { M: 2, m: 2, L: 2, l: 2, H: 1, h: 1, V: 1, v: 1, C: 6, c: 6, S: 4, s: 4, Q: 4, q: 4, T: 2, t: 2, A: 7, a: 7, Z: 0, z: 0 };
const DRAWING = new Set(['L', 'l', 'H', 'h', 'V', 'v', 'C', 'c', 'S', 's', 'Q', 'q', 'T', 't', 'A', 'a']);
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;
const isSpace = (character) => character === ' ' || character === '\t' || character === '\n' || character === '\r' || character === ',';

/** Returns why `d` is not a drawable SVG path (the grammar the app reads), or null when it is fine. */
export function checkSvgPath(d) {
  if (typeof d !== 'string' || d.trim() === '') return 'empty path';
  const text = d;
  let at = 0;
  let command = null;
  let drew = false;
  let started = false;
  const skip = () => {
    while (at < text.length && isSpace(text[at])) at += 1;
  };
  while (true) {
    skip();
    if (at >= text.length) break;
    const byte = text[at];
    if (/[A-Za-z]/.test(byte)) {
      if (!(byte in ARG_COUNT)) return `unknown path command "${byte}"`;
      if (!started && byte !== 'M' && byte !== 'm') return 'path must start with M or m';
      command = byte;
      started = true;
      at += 1;
      if (command === 'Z' || command === 'z') {
        command = null;
        continue;
      }
    } else if (!command) {
      return `expected a path command at character ${at + 1}`;
    }
    const count = ARG_COUNT[command];
    for (let index = 0; index < count; index += 1) {
      skip();
      const match = NUMBER.exec(text.slice(at));
      if (!match) return `expected a number for "${command}" at character ${at + 1}`;
      at += match[0].length;
    }
    if (DRAWING.has(command)) drew = true;
    if (command === 'M') command = 'L';
    else if (command === 'm') command = 'l';
  }
  if (!started) return 'empty path';
  if (!drew) return 'path has no drawing command';
  return null;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function checkLimit(list, label, max) {
  if (typeof list[label] !== 'string' || !list[label].trim()) return `${label} is missing`;
  if (list[label].length > max) return `${label} is longer than ${max} characters`;
  return null;
}

/** Every problem in one shape pack (source pack.json or built bundle); empty means valid. */
export function checkShapePack(pack) {
  const errors = [];
  if (!isObject(pack)) return ['pack is not an object'];
  if (pack.format !== 1) errors.push('format must be 1');
  if (typeof pack.id !== 'string' || !PACK_ID.test(pack.id)) errors.push('id must be a lowercase slug');
  for (const [key, max] of [['name', 60], ['en', 80], ['tagline', 80], ['summary', 200], ['description', 600], ['note', 400]]) {
    const problem = checkLimit(pack, key, max);
    if (problem) errors.push(problem);
  }
  if (typeof pack.author !== 'string' || !pack.author.trim()) errors.push('author is missing');
  if (typeof pack.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(pack.version)) errors.push('version must be x.y.z');
  if (typeof pack.license !== 'string' || !pack.license.trim()) errors.push('license is missing');
  if (typeof pack.icon !== 'string' || !pack.icon.trim()) errors.push('icon is missing');
  if (typeof pack.color !== 'string' || !/^#[0-9a-f]{6}$/.test(pack.color)) errors.push('color must be #rrggbb');
  if (!Array.isArray(pack.categories) || pack.categories.length === 0) {
    errors.push('categories must be a non-empty array');
    return errors;
  }
  const categoryIds = new Set();
  for (const category of pack.categories) {
    if (!isObject(category)) {
      errors.push('category is not an object');
      continue;
    }
    if (typeof category.id !== 'string' || !PACK_ID.test(category.id)) errors.push(`category id ${JSON.stringify(category.id)} is not a slug`);
    if (categoryIds.has(category.id)) errors.push(`duplicate category ${category.id}`);
    categoryIds.add(category.id);
    const name = checkLimit(category, 'name', 24);
    if (name) errors.push(`category ${category.id}: ${name}`);
    const en = checkLimit(category, 'en', 48);
    if (en) errors.push(`category ${category.id}: ${en}`);
    const description = checkLimit(category, 'description', 100);
    if (description) errors.push(`category ${category.id}: ${description}`);
    if (typeof category.color !== 'string' || !/^#[0-9a-f]{6}$/.test(category.color)) errors.push(`category ${category.id}: color must be #rrggbb`);
  }
  if (!Array.isArray(pack.shapes) || pack.shapes.length === 0) {
    errors.push('shapes must be a non-empty array');
    return errors;
  }
  if (pack.shapes.length > SHAPE_LIMITS.maxShapes) errors.push(`too many shapes (${pack.shapes.length}; max ${SHAPE_LIMITS.maxShapes})`);
  const shapeIds = new Set();
  pack.shapes.forEach((shape, index) => {
    const label = `shapes[${index}]${shape && shape.id ? ` (${shape.id})` : ''}`;
    if (!isObject(shape)) {
      errors.push(`${label}: not an object`);
      return;
    }
    if (typeof shape.id !== 'string' || !SHAPE_ID.test(shape.id)) errors.push(`${label}: id must be <pack-id>/<slug>`);
    if (typeof pack.id === 'string' && typeof shape.id === 'string' && !shape.id.startsWith(`${pack.id}/`)) {
      errors.push(`${label}: id must start with "${pack.id}/"`);
    }
    if (shapeIds.has(shape.id)) errors.push(`${label}: duplicate shape id`);
    shapeIds.add(shape.id);
    const name = checkLimit(shape, 'name', 40);
    if (name) errors.push(`${label}: ${name}`);
    const en = checkLimit(shape, 'en', 60);
    if (en) errors.push(`${label}: ${en}`);
    if (typeof shape.category !== 'string' || !categoryIds.has(shape.category)) errors.push(`${label}: unknown category ${JSON.stringify(shape.category)}`);
    if (typeof shape.w !== 'number' || !Number.isFinite(shape.w) || shape.w < SHAPE_LIMITS.minW || shape.w > SHAPE_LIMITS.maxW) {
      errors.push(`${label}: w must be a number in ${SHAPE_LIMITS.minW}..${SHAPE_LIMITS.maxW}`);
    }
    if (typeof shape.h !== 'number' || !Number.isFinite(shape.h) || shape.h < SHAPE_LIMITS.minH || shape.h > SHAPE_LIMITS.maxH) {
      errors.push(`${label}: h must be a number in ${SHAPE_LIMITS.minH}..${SHAPE_LIMITS.maxH}`);
    }
    if (!Array.isArray(shape.paths) || shape.paths.length === 0) {
      errors.push(`${label}: paths must list at least one SVG path`);
    } else if (shape.paths.length > SHAPE_LIMITS.maxPaths) {
      errors.push(`${label}: too many paths (${shape.paths.length}; max ${SHAPE_LIMITS.maxPaths})`);
    } else {
      shape.paths.forEach((path, pathIndex) => {
        const problem = checkSvgPath(path);
        if (problem) errors.push(`${label} path ${pathIndex + 1}: ${problem}`);
      });
    }
    if (shape.text !== undefined) {
      if (!isObject(shape.text)) errors.push(`${label}: text must be an object {x,y,w,h}`);
      else {
        for (const key of ['x', 'y', 'w', 'h']) {
          const value = shape.text[key];
          if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
            errors.push(`${label}: text.${key} must be in 0..1`);
          }
        }
      }
    }
    if (!Array.isArray(shape.keywords) || shape.keywords.length < 3 || shape.keywords.length > 12) {
      errors.push(`${label}: keywords must list 3..12 entries`);
    } else {
      if (new Set(shape.keywords).size !== shape.keywords.length) errors.push(`${label}: keywords must be unique`);
      for (const keyword of shape.keywords) {
        if (typeof keyword !== 'string' || !keyword.trim() || keyword.length > KEYWORD_MAX) errors.push(`${label}: keyword ${JSON.stringify(keyword)} is empty or longer than ${KEYWORD_MAX}`);
      }
    }
  });
  return errors;
}
