// Share only display text, rotation choices, guide roles and saved positions.
// Roster IDs, profiles and drafts stay on this device.
window.RR = window.RR || {};
RR.rotationsLink = (function () {
  "use strict";
  const model = RR.rotations;
  const labels = [...model.order, "L"];
  const slots = Array.from({length:24}, (_, i) =>
    (1 + Math.floor(i / 4)) + (i & 2 ? "s" : "r") + (i & 1 ? "l" : "n"));
  const situation = key => ({r:Number(key[0]), serving:key[1] === "s", libero:key[2] === "l"});
  const record = value => value && typeof value === "object" && !Array.isArray(value);

  function validText(value, limit) {
    return typeof value === "string" && value.length <= 2 * limit && Array.from(value).length <= limit &&
      value === value.trim() && !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value);
  }

  function validPositions(key, positions) {
    if (!record(positions)) return false;
    const {r, serving, libero} = situation(key);
    const f = model.formation(r, serving, libero);
    for (const p of f.players) {
      const xy = positions[p.role];
      if (!Array.isArray(xy) || xy.length !== 2 || xy[1] > 10.5 ||
          ![xy[0],xy[1]].every(v => Number.isFinite(v) && Math.round(v * 100) / 100 === v)) return false;
      p.steps[1] = xy;
    }
    return RR.rotationsPractice.validate(f, serving, false).ok;
  }

  // Catch accidental truncation or edits in transit. Anyone can create a link,
  // so also validate its contents independently on every open.
  function checksum(bytes) {
    let hash = 2166136261;
    for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
    return [hash >>> 24, (hash >>> 16) & 255, (hash >>> 8) & 255, hash & 255];
  }
  function tokenFor(bytes) {
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  // v2 inserts a byte for each rotation after the opening slot. The high
  // nibble selects situation 1–4 and the low nibble selects guide role 1–6.
  // Zero leaves the situation unspecified or turns guides off.
  function rotationChoices(preferred = {}, guides = {}) {
    if (!record(preferred) || !record(guides)) return null;
    const choices = new Array(6).fill(0);
    for (const [r, key] of Object.entries(preferred)) {
      const index = slots.indexOf(key);
      if (index < 0 || key[0] !== r) return null;
      choices[r - 1] = (index % 4 + 1) << 4;
    }
    for (const [r, role] of Object.entries(guides)) {
      const index = model.order.indexOf(role);
      if (!/^[1-6]$/.test(r) || index < 0) return null;
      choices[r - 1] |= index + 1;
    }
    return choices;
  }

  // v1: version, opening slot, eight length-prefixed UTF-8 strings, then
  // 25 bytes per slot (index + 12 unsigned big-endian centimetres) and a checksum.
  function encode(data) {
    try {
      const {name, start, labels:players = {}, slots:points = {}} = data;
      if (!name || !record(players) || !record(points) ||
          !Number.isInteger(start.r) || start.r < 1 || start.r > 6 ||
          typeof start.serving !== "boolean" || typeof start.libero !== "boolean") return null;
      const opening = (start.r - 1) * 4 + Number(start.serving) * 2 + Number(start.libero);
      const choices = rotationChoices(data.preferred, data.guides);
      if (!choices) return null;
      const bytes = choices.some(Boolean) ? [2, opening, ...choices] : [1, opening];
      const encoder = new TextEncoder();
      const strings = [name, ...labels.map(role => players[role] ?? "")];
      for (const [i, text] of strings.entries()) {
        if (!validText(text, i === 0 ? 48 : 12)) return null;
        const utf8 = encoder.encode(text);
        bytes.push(utf8.length, ...utf8);
      }
      for (const key of Object.keys(points).sort()) {
        if (!slots.includes(key) || !validPositions(key, points[key])) return null;
        bytes.push(slots.indexOf(key));
        for (const role of model.order) {
          for (const value of points[key][role]) {
            const cm = Math.round(value * 100);
            bytes.push(cm >>> 8, cm & 255);
          }
        }
      }
      return tokenFor([...bytes, ...checksum(bytes)]);
    } catch {
      return null;
    }
  }

  function decode(token) {
    try {
      // Even 24 slots and maximum-length four-byte text fit in 1,531 characters on v2.
      if (typeof token !== "string" || token.length > 1531 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
      const raw = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
      const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
      const end = bytes.length - 4;
      if (end < 11 || ![1,2].includes(bytes[0]) || !slots[bytes[1]] || tokenFor(bytes) !== token ||
          !checksum(bytes.subarray(0, end)).every((v, i) => bytes[end + i] === v)) return null;
      const decoder = new TextDecoder("utf-8", {fatal:true, ignoreBOM:true});
      let offset = 2;
      const choices = {};
      if (bytes[0] === 2) {
        if (end < 17) return null;
        const preferred = {}, guides = {};
        for (let r = 1; r <= 6; r++) {
          const byte = bytes[offset++];
          const mode = byte >> 4, role = byte & 15;
          if (mode > 4 || role > model.order.length) return null;
          if (mode) preferred[r] = slots[(r - 1) * 4 + mode - 1];
          if (role) guides[r] = model.order[role - 1];
        }
        if (Object.keys(preferred).length) choices.preferred = preferred;
        if (Object.keys(guides).length) choices.guides = guides;
      }
      function text() {
        if (offset >= end) return null;
        const length = bytes[offset++];
        const from = offset;
        offset += length;
        return offset <= end ? decoder.decode(bytes.subarray(from, offset)) : null;
      }
      const name = text();
      if (!name || !validText(name, 48)) return null;
      const players = {};
      for (const role of labels) {
        const label = text();
        if (!validText(label, 12)) return null;
        if (label) players[role] = label;
      }
      if (offset > end || (end - offset) % 25 !== 0) return null;
      const points = {};
      const metres = () => (bytes[offset++] * 256 + bytes[offset++]) / 100;
      while (offset < end) {
        const key = slots[bytes[offset++]];
        if (!key || points[key]) return null;
        const positions = {};
        for (const role of model.order) positions[role] = [metres(), metres()];
        if (!validPositions(key, positions)) return null;
        points[key] = positions;
      }
      return {name, start:situation(slots[bytes[1]]), labels:players, slots:points, ...choices};
    } catch {
      return null;
    }
  }
  return {encode, decode};
})();
