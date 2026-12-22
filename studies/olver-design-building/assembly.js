const AZIMUTH = 45;
const ELEVATION = 30;
const SHADES = 4;
const RADIANS = Math.PI / 180;
const UNIT = Math.sqrt(1.6);
function cameraOf({ scale, azimuth = AZIMUTH, elevation = ELEVATION }) {
    const a = azimuth * RADIANS;
    const e = elevation * RADIANS;
    return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: scale * UNIT };
}
function iso([x, y, z], projection) {
    const { origin } = projection;
    const { sinA, cosA, sinE, cosE, k } = cameraOf(projection);
    return [origin[0] + (x * sinA - y * cosA) * k, origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k];
}
function towardViewer(projection) {
    const { sinA, cosA } = cameraOf(projection);
    return [cosA, sinA];
}
function depthOf([x, y, z], projection) {
    const { sinA, cosA, sinE, cosE } = cameraOf(projection);
    return (x * cosA + y * sinA) * cosE + z * sinE;
}
const tenth = (value) => {
    const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
    return text === "-0" ? "0" : text;
};
function pathOf(points, closed = false) {
    if (!points.length)
        return "";
    return points.map(([x, y], at) => `${at ? "L" : "M"}${tenth(x)} ${tenth(y)}`).join("") + (closed ? "Z" : "");
}
const joinPaths = (paths) => paths.filter(Boolean).join("");
function roundedPlan({ x, y, w, d, r }, steps = 8) {
    const radius = Math.max(0, Math.min(r, w / 2, d / 2));
    const corners = [
        [x + w - radius, y + radius, -90],
        [x + w - radius, y + d - radius, 0],
        [x + radius, y + d - radius, 90],
        [x + radius, y + radius, 180],
    ];
    const out = [];
    for (const [cx, cy, start] of corners) {
        const count = radius > 0 ? steps : 0;
        for (let step = 0; step <= count; step++) {
            const angle = (start + (count ? (90 * step) / count : 45)) * RADIANS;
            out.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
        }
    }
    return out;
}
function signedArea(points) {
    let area = 0;
    for (let index = 0; index < points.length; index++) {
        const [ax, ay] = points[index];
        const [bx, by] = points[(index + 1) % points.length];
        area += ax * by - bx * ay;
    }
    return area / 2;
}
const oriented = (points) => (signedArea(points) < 0 ? [...points].reverse() : points);
function convexHull(points) {
    const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (sorted.length < 3)
        return sorted;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    for (const point of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0)
            lower.pop();
        lower.push(point);
    }
    const upper = [];
    for (let index = sorted.length - 1; index >= 0; index--) {
        const point = sorted[index];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0)
            upper.pop();
        upper.push(point);
    }
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
function runsOf(flags, want) {
    const count = flags.length;
    const runs = [];
    const start = flags.findIndex((flag, index) => flag !== flags[(index + count - 1) % count]);
    if (start < 0)
        return flags[0] === want ? [Array.from({ length: count + 1 }, (_, index) => index % count)] : [];
    let run = null;
    for (let step = 0; step < count; step++) {
        const index = (start + step) % count;
        if (flags[index] === want) {
            if (!run)
                run = [index];
            run.push((index + 1) % count);
        }
        else if (run) {
            runs.push(run);
            run = null;
        }
    }
    if (run)
        runs.push(run);
    return runs;
}
function extrude(ring, z, height, projection, options = {}) {
    const convex = options.convex ?? true;
    const count = ring.length;
    const counter = signedArea(ring) > 0;
    const [vx, vy] = towardViewer(projection);
    const { sinA, cosA } = cameraOf(projection);
    const normals = ring.map(([ax, ay], index) => {
        const [bx, by] = ring[(index + 1) % count];
        const dx = bx - ax;
        const dy = by - ay;
        const length = Math.hypot(dx, dy) || 1;
        return (counter ? [dy / length, -dx / length] : [-dy / length, dx / length]);
    });
    const facing = normals.map(([nx, ny]) => nx * vx + ny * vy > 1e-9);
    const top = ring.map(([x, y]) => iso([x, y, z + height], projection));
    const bottom = ring.map(([x, y]) => iso([x, y, z], projection));
    const outline = [];
    const crease = [];
    for (const run of runsOf(facing, false))
        outline.push(pathOf(run.map((index) => top[index])));
    for (const run of runsOf(facing, true)) {
        crease.push(pathOf(run.map((index) => top[index])));
        if (height > 0)
            outline.push(pathOf(run.map((index) => bottom[index])));
    }
    if (height > 0) {
        for (let index = 0; index < count; index++) {
            if (facing[(index + count - 1) % count] !== facing[index])
                outline.push(pathOf([top[index], bottom[index]]));
        }
    }
    let fill;
    if (convex) {
        fill = pathOf(convexHull([...top, ...bottom]), true);
    }
    else {
        const parts = [pathOf(oriented(top), true), pathOf(oriented(bottom), true)];
        for (let index = 0; index < count; index++) {
            if (!facing[index])
                continue;
            const next = (index + 1) % count;
            parts.push(pathOf(oriented([top[index], top[next], bottom[next], bottom[index]]), true));
        }
        fill = parts.join("");
    }
    const buckets = Array.from({ length: SHADES }, () => []);
    if (height > 0) {
        const [lx, ly] = [-sinA, cosA];
        for (let index = 0; index < count; index++) {
            if (!facing[index])
                continue;
            const [nx, ny] = normals[index];
            const lit = (nx * lx + ny * ly + 1) / 2;
            const shade = Math.min(SHADES - 1, Math.max(0, Math.floor(lit * SHADES)));
            const next = (index + 1) % count;
            buckets[shade].push(pathOf(oriented([top[index], top[next], bottom[next], bottom[index]]), true));
        }
    }
    let bevel;
    if (options.bevel && options.bevel > 0) {
        const by = options.bevel;
        const inset = ring.map(([x, y], index) => {
            const [ax, ay] = normals[(index + count - 1) % count];
            const [bx, by2] = normals[index];
            const mx = ax + bx;
            const my = ay + by2;
            const length = Math.hypot(mx, my) || 1;
            return [x - (mx / length) * by, y - (my / length) * by];
        });
        const insetTop = inset.map(([x, y]) => iso([x, y, z + height], projection));
        bevel = runsOf(facing, true)
            .map((run) => pathOf([top[run[0]], ...run.slice(1, -1).map((index) => insetTop[index]), top[run[run.length - 1]]]))
            .join("");
    }
    return {
        fill,
        outline: outline.join(""),
        crease: crease.join(""),
        top: pathOf(oriented(top), true),
        shades: buckets.map((paths) => paths.join("")),
        bevel,
    };
}
const ringOf = (plan, steps = 8) => roundedPlan(plan, steps);
function slabOf(plan, z, height, projection, steps = 8, bevel = 0) {
    return extrude(ringOf(plan, steps), z, height, projection, { convex: true, bevel });
}
function circleRing(cx, cy, radius, steps = 40) {
    return Array.from({ length: steps }, (_, step) => {
        const angle = (step / steps) * Math.PI * 2;
        return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
    });
}
function cylinder(cx, cy, radius, z, height, projection, steps = 32, bevel = 0) {
    return extrude(circleRing(cx, cy, radius, steps), z, height, projection, { convex: true, bevel });
}
const insetPlan = ({ x, y, w, d, r }, by) => ({ x: x + by, y: y + by, w: w - by * 2, d: d - by * 2, r: Math.max(0, r - by) });
function onTop(points, z, projection, closed = false) {
    return pathOf(points.map(([x, y]) => iso([x, y, z], projection)), closed);
}
const planOutline = (plan, z, projection, steps = 8) => onTop(ringOf(plan, steps), z, projection, true);
const lineOnTop = (from, to, z, projection) => onTop([from, to], z, projection);
const segment = (from, to, projection) => pathOf([iso(from, projection), iso(to, projection)]);
const rise = (at, from, to, projection) => segment([at[0], at[1], from], [at[0], at[1], to], projection);
const ring = (cx, cy, radius, z, projection, steps = 40) => onTop(circleRing(cx, cy, radius, steps), z, projection, true);
const pointsAt = (points, projection) => points.map((point) => iso(point, projection));
function dotGrid(x, y, columns, rows, gap, z, projection) {
    const dots = [];
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++)
            dots.push(iso([x + column * gap, y + row * gap, z], projection));
    }
    return dots;
}
function corners({ x, y, w, d }, inset = 0) {
    return [
        [x + inset, y + inset],
        [x + w - inset, y + inset],
        [x + inset, y + d - inset],
        [x + w - inset, y + d - inset],
    ];
}
function boxCorners({ x, y, w, d }, z0, z1) {
    const out = [];
    for (const px of [x, x + w])
        for (const py of [y, y + d])
            for (const z of [z0, z1])
                out.push([px, py, z]);
    return out;
}
function knurl(cx, cy, radius, z0, z1, count, projection, inset = 0.4) {
    const [vx, vy] = towardViewer(projection);
    const lines = [];
    for (let index = 0; index < count; index++) {
        const angle = (index / count) * Math.PI * 2;
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        if (nx * vx + ny * vy < 0.15)
            continue;
        lines.push(segment([cx + radius * nx, cy + radius * ny, z0 + inset], [cx + radius * nx, cy + radius * ny, z1 - inset], projection));
    }
    return lines.join("");
}
function sideArc(cx, cy, radius, z, projection, steps = 24) {
    const [vx, vy] = towardViewer(projection);
    const facing = Math.atan2(vy, vx);
    const points = [];
    for (let step = 0; step <= steps; step++) {
        const angle = facing - Math.PI / 2 + (step / steps) * Math.PI;
        points.push(iso([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), z], projection));
    }
    return pathOf(points);
}
function ringSeam(ring, z, projection) {
    const count = ring.length;
    const counter = signedArea(ring) > 0;
    const [vx, vy] = towardViewer(projection);
    const facing = ring.map(([ax, ay], index) => {
        const [bx, by] = ring[(index + 1) % count];
        const dx = bx - ax;
        const dy = by - ay;
        const [nx, ny] = counter ? [dy, -dx] : [-dy, dx];
        return nx * vx + ny * vy > 1e-9;
    });
    return runsOf(facing, true).map((run) => pathOf(run.map((index) => iso([ring[index][0], ring[index][1], z], projection)))).join("");
}
const sideSeam = (plan, z, projection, steps = 8) => ringSeam(ringOf(plan, steps), z, projection);
function sideRing(center, radius, axis, projection, steps = 20) {
    const [px, py, pz] = center;
    const points = [];
    for (let step = 0; step < steps; step++) {
        const angle = (step / steps) * Math.PI * 2;
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        points.push(iso(axis === "x" ? [px, py + u, pz + v] : [px + u, py, pz + v], projection));
    }
    return pathOf(points, true);
}
function coil(from, to, center, radius, turns, axis, projection, perTurn = 16) {
    const count = Math.max(1, Math.round(turns * perTurn));
    const back = [];
    const front = [];
    let run = [];
    let near = null;
    for (let index = 0; index <= count; index++) {
        const share = index / count;
        const angle = share * turns * Math.PI * 2;
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        const along = from + (to - from) * share;
        const point = axis === "x" ? [along, center[0] + u, center[1] + v] : [center[0] + u, along, center[1] + v];
        const normal = axis === "x" ? [0, Math.cos(angle), Math.sin(angle)] : [Math.cos(angle), 0, Math.sin(angle)];
        const facing = depthOf(normal, projection) > 0;
        const flat = iso(point, projection);
        if (near === null)
            near = facing;
        if (facing !== near) {
            run.push(flat);
            (near ? front : back).push(pathOf(run));
            run = [flat];
            near = facing;
            continue;
        }
        run.push(flat);
    }
    if (run.length > 1)
        (near ? front : back).push(pathOf(run));
    return { back: back.join(""), front: front.join("") };
}
function topTicks(from, to, step, every, edge, z, lengths, projection, axis = "x") {
    const minor = [];
    const major = [];
    const first = Math.ceil(from / step) * step;
    for (let at = first, index = Math.round(first / step); at <= to + 1e-9; at += step, index++) {
        const big = index % every === 0;
        const length = big ? lengths[1] : lengths[0];
        const a = axis === "x" ? [at, edge] : [edge, at];
        const b = axis === "x" ? [at, edge + length] : [edge + length, at];
        (big ? major : minor).push(lineOnTop(a, b, z, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
function sideTicks(from, to, step, every, face, top, lengths, projection, axis = "x") {
    const minor = [];
    const major = [];
    const first = Math.ceil(from / step) * step;
    for (let at = first, index = Math.round(first / step); at <= to + 1e-9; at += step, index++) {
        const big = index % every === 0;
        const length = big ? lengths[1] : lengths[0];
        const a = axis === "x" ? [at, face, top] : [face, at, top];
        const b = axis === "x" ? [at, face, top - length] : [face, at, top - length];
        (big ? major : minor).push(segment(a, b, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
function radialTicks(cx, cy, radius, count, every, z, lengths, projection, from = 0, span = Math.PI * 2) {
    const minor = [];
    const major = [];
    const closed = Math.abs(span - Math.PI * 2) < 1e-9;
    const steps = closed ? count : count + 1;
    for (let index = 0; index < steps; index++) {
        const angle = from + (index / count) * span;
        const big = index % every === 0;
        const inner = radius - (big ? lengths[1] : lengths[0]);
        const sx = Math.sin(angle);
        const sy = -Math.cos(angle);
        (big ? major : minor).push(lineOnTop([cx + sx * inner, cy + sy * inner], [cx + sx * radius, cy + sy * radius], z, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
const haloOf = (plan, z, height, projection) => slabOf(plan, z, height, projection).fill;
function axisVector(projection, [dx, dy, dz]) {
    const origin = iso([0, 0, 0], projection);
    const moved = iso([dx, dy, dz], projection);
    return [moved[0] - origin[0], moved[1] - origin[1]];
}
const fine = (value) => Math.round(value * 100) / 100;
function translateAlong(projection, by) {
    const [x, y] = axisVector(projection, by);
    return `translate(${fine(x)} ${fine(y)})`;
}
const thousandth = (value) => Math.round(value * 1000) / 1000;
function axesAt(at, z, projection) {
    const origin = iso([at[0], at[1], z], projection);
    const along = (point) => {
        const [px, py] = iso(point, projection);
        return [px - origin[0], py - origin[1]];
    };
    return { origin, x: along([at[0] + 1, at[1], z]), y: along([at[0], at[1] + 1, z]), z: along([at[0], at[1], z + 1]) };
}
const matrixOf = (u, v, origin) => `matrix(${thousandth(u[0])} ${thousandth(u[1])} ${thousandth(v[0])} ${thousandth(v[1])} ${thousandth(origin[0])} ${thousandth(origin[1])})`;
function holdStill(element, [dx, dy]) {
    const text = dx || dy ? `translate(${-dx} ${-dy})` : "";
    element.querySelectorAll("[data-hold]").forEach((node) => (text ? node.setAttribute("transform", text) : node.removeAttribute("transform")));
}
function topMatrix(at, z, projection, along = "x") {
    const { origin, x, y } = axesAt(at, z, projection);
    return along === "x" ? matrixOf(x, y, origin) : matrixOf([-y[0], -y[1]], x, origin);
}
function sideMatrix(at, z, projection, face) {
    const { origin, x, y, z: up } = axesAt(at, z, projection);
    const down = [-up[0], -up[1]];
    return face === "left" ? matrixOf(x, down, origin) : matrixOf([-y[0], -y[1]], down, origin);
}
function screenRise(height, projection) {
    const { cosE, k } = cameraOf(projection);
    return height * cosE * k;
}
function fitProjection(points, width, height, { pad = 24, headroom = 0, azimuth = AZIMUTH, elevation = ELEVATION } = {}) {
    const unit = { origin: [0, 0], scale: 1, azimuth, elevation };
    const flat = points.map((point) => iso(point, unit));
    const xs = flat.map(([x]) => x);
    const ys = flat.map(([, y]) => y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const up = Math.min(...ys);
    const down = Math.max(...ys);
    const scale = Math.min((width - pad * 2) / (right - left), (height - pad * 2 - headroom) / (down - up));
    return {
        origin: [width / 2 - ((left + right) / 2) * scale, headroom + (height - headroom) / 2 - ((up + down) / 2) * scale],
        scale,
        azimuth,
        elevation,
    };
}
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attrs = (pairs) => Object.entries(pairs)
    .filter(([, value]) => value !== undefined && value !== false)
    .map(([key, value]) => ` ${key}="${escape(String(value))}"`)
    .join("");
function solidSvg(paths, { tone = "hi", crease = "faint", halo = false, lit = false, flat = false, className, inner = "" } = {}) {
    const parts = [];
    if (halo)
        parts.push(`<path class="iso-halo" d="${paths.fill}"/>`);
    parts.push(`<path class="iso-fill" d="${paths.fill}"/>`);
    if (!flat) {
        paths.shades.forEach((d, shade) => {
            if (d)
                parts.push(`<path class="iso-shade" data-shade="${shade}" d="${d}"/>`);
        });
        parts.push(`<path class="iso-top" d="${paths.top}"/>`);
    }
    if (crease !== "none" && paths.crease)
        parts.push(`<path class="iso-line iso-crease" data-tone="${crease}" d="${paths.crease}"/>`);
    if (crease !== "none" && paths.bevel)
        parts.push(`<path class="iso-line iso-bevel" data-tone="${crease}" d="${paths.bevel}"/>`);
    if (inner)
        parts.push(inner);
    parts.push(`<path class="iso-line iso-edge" data-tone="${tone}" d="${paths.outline}"/>`);
    return `<g${attrs({ class: className ? `iso-solid ${className}` : "iso-solid", "data-lit": lit ? "" : undefined, "data-seamless": paths.seamless ? "" : undefined })}>${parts.join("")}</g>`;
}
function lineSvg(d, { tone = "lo", dotted = false, dashed = false, flow = false, className, free } = {}) {
    if (!d)
        return "";
    return `<path${attrs({
        class: className ? `iso-line ${className}` : "iso-line",
        "data-tone": tone,
        "data-free": free === true ? "" : free || undefined,
        "data-dotted": dotted ? "" : undefined,
        "data-dashed": dashed ? "" : undefined,
        "data-flow": flow ? "" : undefined,
        d,
    })}/>`;
}
function dotsSvg(points, { size = 0.5, tone = "mid", pulse = false } = {}) {
    const dots = points
        .map(([x, y, alpha], index) => `<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"${alpha !== undefined && alpha < 1 ? ` fill-opacity="${Math.max(0, alpha).toFixed(2)}"` : ""}${pulse ? ` data-pulse="" style="--pulse-at:${(index * 137) % 1600}ms"` : ""}/>`)
        .join("");
    return `<g class="iso-dots" data-tone="${tone}">${dots}</g>`;
}
function fadedSvg(list, style = {}) {
    const groups = new Map();
    for (const entry of list) {
        const [d, alpha] = Array.isArray(entry) ? entry : [entry.d, entry.alpha];
        if (!d || !(alpha > 0.02))
            continue;
        const level = Math.min(1, Math.round(alpha * 20) / 20);
        groups.set(level, (groups.get(level) ?? "") + d);
    }
    return [...groups].map(([alpha, d]) => (alpha >= 1 ? lineSvg(d, style) : `<g opacity="${alpha.toFixed(2)}">${lineSvg(d, style)}</g>`)).join("");
}
function fadeLineSvg(points, { fade = [0, 0], tone = "lo", className, stops = 6 } = {}) {
    if (points.length < 2)
        return "";
    const ease = (t) => t * t * (3 - 2 * t);
    const hashOf = (text) => {
        let hash = 2166136261;
        for (let index = 0; index < text.length; index++)
            hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
        return (hash >>> 0).toString(36);
    };
    const lengths = [0];
    for (let index = 1; index < points.length; index++)
        lengths.push(lengths[index - 1] + Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]));
    const at = (length) => {
        let index = 1;
        while (index < points.length - 1 && lengths[index] < length)
            index++;
        const span = lengths[index] - lengths[index - 1] || 1;
        const t = Math.max(0, Math.min(1, (length - lengths[index - 1]) / span));
        return [points[index - 1][0] + (points[index][0] - points[index - 1][0]) * t, points[index - 1][1] + (points[index][1] - points[index - 1][1]) * t];
    };
    const pieceOf = (from, to) => [at(from), ...points.filter((_, index) => lengths[index] > from + 1e-6 && lengths[index] < to - 1e-6), at(to)];
    const total = lengths[lengths.length - 1];
    if (total < 1e-6)
        return "";
    let [start, end] = Array.isArray(fade) ? fade : [fade, fade];
    if (start + end > total) {
        const share = total / (start + end);
        start *= share;
        end *= share;
    }
    const paint = `var(--anatomy-${tone})`;
    const ramp = (piece, rising) => {
        const d = pathOf(piece);
        const [x1, y1] = piece[0];
        const [x2, y2] = piece[piece.length - 1];
        const id = `iso-fade-${hashOf(`${d}|${tone}|${rising}`)}`;
        const marks = Array.from({ length: stops + 1 }, (_, index) => {
            const t = index / stops;
            const alpha = ease(rising ? t : 1 - t);
            return `<stop offset="${t.toFixed(3)}" stop-opacity="${alpha.toFixed(3)}" style="stop-color:${paint}"/>`;
        }).join("");
        const gradient = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${tenth(x1)}" y1="${tenth(y1)}" x2="${tenth(x2)}" y2="${tenth(y2)}">${marks}</linearGradient>`;
        return `<defs>${gradient}</defs><path${attrs({ class: className ? `iso-line ${className}` : "iso-line", "data-tone": tone, "data-free": rising ? "start" : "end", d, style: `stroke:url(#${id})` })}/>`;
    };
    const parts = [];
    if (start > 0.05)
        parts.push(ramp(pieceOf(0, start), true));
    if (total - end - start > 0.05)
        parts.push(lineSvg(pathOf(pieceOf(start, total - end)), { tone, className }));
    if (end > 0.05)
        parts.push(ramp(pieceOf(total - end, total), false));
    return `<g class="iso-fade">${parts.join("")}</g>`;
}
function wireSvg(from, to, { via = [], tone = "lo", dotted = false, dashed = false, flow = false, ends = "both", size = 1.2 } = {}) {
    const d = pathOf([from, ...via, to]);
    const end = ([x, y]) => `<circle class="iso-wire-end" cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"/>`;
    return `<g class="iso-wire" data-tone="${tone}">${lineSvg(d, { tone, dotted, dashed, flow })}${ends === "both" || ends === "from" ? end(from) : ""}${ends === "both" || ends === "to" ? end(to) : ""}</g>`;
}
function faceTextSvg(transform, text, { size = 3, tone = "mid", anchor = "start" } = {}) {
    return `<text class="iso-face-text" data-tone="${tone}" transform="${transform}" font-size="${size}" text-anchor="${anchor}">${escape(text)}</text>`;
}
function groupSvg(children, extra = {}) {
    return `<g${attrs(extra)}>${Array.isArray(children) ? children.join("") : children}</g>`;
}
function figureSvg({ width, height, label, body, standalone = false, className }) {
    const style = standalone ? `<style>${ISO_CSS}</style>` : "";
    return `<svg${attrs({
        xmlns: "http://www.w3.org/2000/svg",
        class: `iso-svg${standalone ? " iso" : ""}${className ? ` ${className}` : ""}`,
        "data-theme": standalone || undefined,
        viewBox: `0 0 ${width} ${height}`,
        role: "img",
        "aria-label": label,
    })}>${style}${Array.isArray(body) ? body.join("") : body}</svg>`;
}
function swatchSvg(mark) {
    if (mark === "raised" || mark === "flat" || mark === "lit") {
        const body = mark === "flat" ? "M2 6.5 8 3.5 14 6.5 8 9.5Z" : "M2 4.5 8 1.5 14 4.5 14 6 8 9 2 6Z";
        const crease = mark === "flat" ? "" : `<path class="iso-swatch-crease" d="M2 4.5 8 7.5 14 4.5"/>`;
        return `<svg class="iso-swatch" data-mark="${mark}" viewBox="0 0 16 10" aria-hidden="true"><path d="${body}"/>${crease}</svg>`;
    }
    return `<svg class="iso-swatch" data-mark="${mark}" viewBox="0 0 16 10" aria-hidden="true"><path d="M1.5 5h13"/></svg>`;
}
function plateHtml({ fig, title, hint, readout = "", keys = [], caption, body }) {
    const corner = (name, text, extra = "") => `<span class="iso-plate-corner" data-corner="${name}"${extra}>${escape(text)}</span>`;
    const legend = keys.length || caption
        ? `<figcaption class="iso-legend">${keys.length ? `<span class="iso-keys">${keys.map((key) => `<span class="iso-key">${swatchSvg(key.mark)}${escape(key.label)}</span>`).join("")}</span>` : ""}${caption ? `<span class="iso-caption">${escape(caption)}</span>` : ""}</figcaption>`
        : "";
    return `<figure class="iso-figure"><div class="iso-plate"><div class="iso-plate-corners" aria-hidden="true">${corner("fig", fig)}${title ? corner("title", title) : ""}${hint ? corner("hint", hint) : ""}${corner("readout", readout, " data-readout")}</div>${body}</div>${legend}</figure>`;
}
function pageHtml({ title, theme = "dark", body, script = "", width = 650 }) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><style>${ISO_CSS}${PAGE_CSS.replace("__WIDTH__", String(width))}</style></head><body class="iso" data-theme="${theme}"><main class="iso-page">${body}</main>${script ? `<script type="module">${script.replace(/<\/(script)/gi, "<\\/$1")}<\/script>` : ""}</body></html>`;
}
const PAGE_CSS = `
*{box-sizing:border-box}
html{color-scheme:dark}
body[data-theme="light"]{color-scheme:light}
body{margin:0;background:var(--anatomy-page);color:var(--anatomy-text);font:14px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.iso-page{width:min(__WIDTH__px,100% - 32px);margin:64px auto 96px}
`;
const ISO_CSS = `
.iso{
  --anatomy-page:#0b0b0b;--anatomy-card:#131313;--anatomy-text:#a3a3a3;--anatomy-strong:#e6e6e6;--anatomy-muted:#6e6e6e;
  --anatomy-paper:#131313;--anatomy-face:#1b1b1b;--anatomy-top:#1c1c1c;
  --anatomy-shade-0:#0f0f0f;--anatomy-shade-1:#121212;--anatomy-shade-2:#151515;--anatomy-shade-3:#181818;
  --anatomy-lit-top:#262626;--anatomy-lit-shade:#1d1d1d;
  --anatomy-hi:#d4d4d4;--anatomy-mid:#6a6a6a;--anatomy-lo:#3e3e3e;--anatomy-faint:#2a2a2a;--anatomy-lit:#ffffff;
  --anatomy-halo:#050505;--anatomy-halo-opacity:.9;--anatomy-dot:#e6e6e6;
  --anatomy-red:#ff6b6b;--anatomy-green:#6be0a0;--anatomy-blue:#6b9bff;
  --anatomy-weight:.6px;--anatomy-ease:cubic-bezier(.32,.72,0,1);
  --anatomy-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --anatomy-lift:inset 0 1px 0 0 #ffffff0a,inset 0 0 0 1px #ffffff06,0 0 0 1px #00000026,0 1px 1px -.5px #00000014,0 3px 3px -1.5px #00000014,0 6px 6px -3px #00000014,0 12px 12px -6px #00000014;
}
.iso[data-theme="light"]{
  --anatomy-page:#f2f2ef;--anatomy-card:#fbfbfa;--anatomy-text:#57575a;--anatomy-strong:#18181a;--anatomy-muted:#8c8c90;
  --anatomy-paper:#fbfbfa;--anatomy-face:#ffffff;--anatomy-top:#ffffff;
  --anatomy-shade-0:#dcdcd9;--anatomy-shade-1:#e5e5e2;--anatomy-shade-2:#ededea;--anatomy-shade-3:#f4f4f1;
  --anatomy-lit-top:#ffffff;--anatomy-lit-shade:#eeeeeb;
  --anatomy-hi:#26262a;--anatomy-mid:#8a8a8f;--anatomy-lo:#b4b4b8;--anatomy-faint:#d4d4d6;--anatomy-lit:#000000;
  --anatomy-halo:#8a8a80;--anatomy-halo-opacity:.32;--anatomy-dot:#3a3a3e;
  --anatomy-red:#e5484d;--anatomy-green:#30a46c;--anatomy-blue:#3e63dd;
  --anatomy-lift:inset 0 1px 0 0 #ffffff,0 0 0 1px #0000000f,0 1px 1px -.5px #0000000a,0 3px 3px -1.5px #0000000a,0 6px 6px -3px #0000000a,0 12px 12px -6px #0000000a;
}
.iso-svg{display:block;width:100%;height:auto;overflow:visible}
.iso-svg path,.iso-svg circle{vector-effect:non-scaling-stroke}
.iso-fill{fill:var(--anatomy-paper);stroke:none}
.iso-solid[data-lit]>.iso-fill{fill:var(--anatomy-face)}
.iso-shade,.iso-top{stroke:none}
.iso-shade[data-shade="0"]{fill:var(--anatomy-shade-0)}
.iso-shade[data-shade="1"]{fill:var(--anatomy-shade-1)}
.iso-shade[data-shade="2"]{fill:var(--anatomy-shade-2)}
.iso-shade[data-shade="3"]{fill:var(--anatomy-shade-3)}
.iso-top{fill:var(--anatomy-top)}
.iso-solid[data-lit]>.iso-top{fill:var(--anatomy-lit-top)}
.iso-solid[data-lit]>.iso-shade{fill:var(--anatomy-lit-shade)}
.iso-solid[data-seamless]>.iso-shade,.iso-solid[data-seamless]>.iso-top{stroke-width:.4;stroke-linejoin:round}
.iso-solid[data-seamless]>.iso-shade[data-shade="0"]{stroke:var(--anatomy-shade-0)}
.iso-solid[data-seamless]>.iso-shade[data-shade="1"]{stroke:var(--anatomy-shade-1)}
.iso-solid[data-seamless]>.iso-shade[data-shade="2"]{stroke:var(--anatomy-shade-2)}
.iso-solid[data-seamless]>.iso-shade[data-shade="3"]{stroke:var(--anatomy-shade-3)}
.iso-solid[data-seamless]>.iso-top{stroke:var(--anatomy-top)}
.iso-solid[data-seamless][data-lit]>.iso-top{stroke:var(--anatomy-lit-top)}
.iso-solid[data-seamless][data-lit]>.iso-shade{stroke:var(--anatomy-lit-shade)}
.iso-solid[data-lit]>.iso-edge{stroke:var(--anatomy-lit)}
.iso-halo{fill:var(--anatomy-halo);stroke:none;filter:blur(9px);opacity:var(--anatomy-halo-opacity);transform:translateY(3px)}
.iso-line{fill:none;stroke:var(--anatomy-lo);stroke-width:var(--anatomy-weight);stroke-linecap:round;stroke-linejoin:round}
.iso-line[data-tone="hi"]{stroke:var(--anatomy-hi)}
.iso-line[data-tone="mid"]{stroke:var(--anatomy-mid)}
.iso-line[data-tone="lo"]{stroke:var(--anatomy-lo)}
.iso-line[data-tone="faint"]{stroke:var(--anatomy-faint)}
.iso-line[data-tone="lit"]{stroke:var(--anatomy-lit)}
.iso-line[data-tone="red"]{stroke:var(--anatomy-red)}
.iso-line[data-tone="green"]{stroke:var(--anatomy-green)}
.iso-line[data-tone="blue"]{stroke:var(--anatomy-blue)}
.iso-line[data-dotted]{stroke-dasharray:.01 3.5;stroke-width:1}
.iso-line[data-dashed]{stroke-dasharray:3 3}
.iso-line[data-flow]{stroke-dasharray:2 6}
.iso-wire-end{fill:var(--anatomy-paper);stroke:var(--anatomy-lo);stroke-width:var(--anatomy-weight)}
.iso-wire[data-tone="hi"] .iso-wire-end{stroke:var(--anatomy-hi)}
.iso-wire[data-tone="mid"] .iso-wire-end{stroke:var(--anatomy-mid)}
.iso-wire[data-tone="faint"] .iso-wire-end{stroke:var(--anatomy-faint)}
.iso-wire[data-tone="lit"] .iso-wire-end{stroke:var(--anatomy-lit)}
.iso-dots circle{fill:var(--anatomy-dot);stroke:none;opacity:.32}
.iso-dots[data-tone="hi"] circle{opacity:.85}
.iso-dots[data-tone="mid"] circle{opacity:.45}
.iso-dots[data-tone="lo"] circle{opacity:.22}
.iso-dots[data-tone="faint"] circle{opacity:.12}
.iso-face-text{fill:var(--anatomy-mid);font-family:var(--anatomy-mono);letter-spacing:.04em}
.iso-face-text[data-tone="hi"]{fill:var(--anatomy-hi)}
.iso-face-text[data-tone="lo"]{fill:var(--anatomy-lo)}
.iso-face-text[data-tone="faint"]{fill:var(--anatomy-faint)}
.tb-body{fill:var(--anatomy-shade-2);stroke:none}
.tb-shine{fill:var(--anatomy-top);stroke:none}
.tb-shade{fill:var(--anatomy-shade-0);stroke:none}
.tb-ring{fill:none;stroke:var(--anatomy-lo);stroke-width:.45;stroke-linecap:butt;stroke-linejoin:round}
.tb-ring[data-tone="mid"]{stroke:var(--anatomy-mid)}
.tb-ring[data-tone="faint"]{stroke:var(--anatomy-faint)}
.tb-ring[data-tone="hi"]{stroke:var(--anatomy-hi)}
@keyframes iso-flow{to{stroke-dashoffset:-32}}
@keyframes iso-pulse{0%,100%{opacity:.18}12%{opacity:1}40%{opacity:.18}}
.iso-line[data-flow]{animation:iso-flow 1600ms linear infinite}
.iso-dots circle[data-pulse]{animation:iso-pulse 1600ms steps(1,end) infinite;animation-delay:var(--pulse-at,0ms)}
.iso-figure{margin:32px 0 36px}
.iso-plate{position:relative;padding:52px 24px;border-radius:0;background:var(--anatomy-card);box-shadow:0 0 0 1px var(--anatomy-mid);--anatomy-paper:var(--anatomy-card)}
.iso-plate-corners{position:absolute;inset:18px 20px;pointer-events:none}
.iso-plate-corner{position:absolute;color:var(--anatomy-muted);font-family:var(--anatomy-mono);font-size:10.5px;line-height:1;letter-spacing:.04em;white-space:nowrap}
.iso-plate-corner[data-corner="fig"]{top:0;left:0;color:var(--anatomy-text)}
.iso-plate-corner[data-corner="title"]{top:0;right:0;text-transform:uppercase;letter-spacing:.1em}
.iso-plate-corner[data-corner="hint"]{bottom:0;left:0;text-transform:uppercase;letter-spacing:.1em}
.iso-plate-corner[data-corner="readout"]{right:0;bottom:0;color:var(--anatomy-text);font-variant-numeric:tabular-nums}
.iso-plate .iso-svg{margin:0 auto}
.iso-legend{display:grid;gap:8px;margin-top:12px;color:var(--anatomy-muted);font-size:13px;line-height:1.55}
.iso-keys{display:flex;flex-wrap:wrap;gap:6px 18px}
.iso-key{display:inline-flex;align-items:center;gap:7px}
.iso-swatch{width:16px;height:10px;flex:none;overflow:visible}
.iso-swatch path{fill:none;stroke:var(--anatomy-hi);stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.iso-swatch[data-mark="raised"] path,.iso-swatch[data-mark="flat"] path{stroke:var(--anatomy-mid)}
.iso-swatch[data-mark="lit"] path{stroke:var(--anatomy-lit)}
.iso-swatch[data-mark="dim"] path{stroke:var(--anatomy-lo)}
.iso-swatch[data-mark="dotted"] path{stroke-dasharray:.01 3;stroke-width:1.4}
.iso-swatch[data-mark="dashed"] path{stroke-dasharray:3 2.5}
.iso-swatch[data-mark="red"] path{stroke:var(--anatomy-red)}
.iso-swatch[data-mark="green"] path{stroke:var(--anatomy-green)}
.iso-swatch[data-mark="blue"] path{stroke:var(--anatomy-blue)}
.iso-swatch-crease{stroke:var(--anatomy-lo)!important}
@media (max-width:560px){.iso-plate{padding:48px 12px 70px}.iso-plate-corner[data-corner="hint"]{bottom:18px}}
@media (prefers-reduced-motion:reduce){.iso-line[data-flow],.iso-dots circle[data-pulse]{animation:none}}
`;

const P={"origin":[395.0092133928214,697.8628704848834],"scale":1.3723455599718388,"azimuth":32,"elevation":26}, PARTS=[{"v":[[-40,-55,-22],[40,-55,-22],[40,125,-22],[-40,125,-22],[-40,-55,0],[40,-55,0],[40,125,0],[-40,125,0]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-40,-40,0],"b":[40,-40,0],"n":[0,0,1]},{"a":[-40,-10,0],"b":[40,-10,0],"n":[0,0,1]},{"a":[-40,20,0],"b":[40,20,0],"n":[0,0,1]},{"a":[-40,50,0],"b":[40,50,0],"n":[0,0,1]},{"a":[-40,80,0],"b":[40,80,0],"n":[0,0,1]},{"a":[-40,110,0],"b":[40,110,0],"n":[0,0,1]}],"tone":"lo","step":0,"move":[0,0,0],"floor":true},{"v":[[-10,9.7,0],[-10,-11.3,0],[10,-11.3,0],[10,9.7,0],[-10,9.7,9.5],[-10,-11.3,9.5],[10,-11.3,9.5],[10,9.7,9.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":1,"move":[0,0,50],"turned":true},{"v":[[-17,19,9.5],[-17,-19,9.5],[17,-19,9.5],[17,19,9.5],[-17,19,12.5],[-17,-19,12.5],[17,-19,12.5],[17,19,12.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":1,"move":[0,0,50],"dots":[[-13,15,12.5],[13,15,12.5],[-13,-15,12.5],[13,-15,12.5]],"turned":true},{"v":[[-14,0.7,12.5],[-14,-0.7,12.5],[14,-0.7,12.5],[14,0.7,12.5],[-14,0.7,50],[-14,-0.7,50],[14,-0.7,50],[14,0.7,50]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":1,"move":[0,0,50],"inner":true,"stay":2,"holes":[[[-7.4,0.7,23],[-7.56,0.7,23.69],[-8,0.7,24.25],[-8.64,0.7,24.56],[-9.36,0.7,24.56],[-10,0.7,24.25],[-10.44,0.7,23.69],[-10.6,0.7,23],[-10.44,0.7,22.31],[-10,0.7,21.75],[-9.36,0.7,21.44],[-8.64,0.7,21.44],[-8,0.7,21.75],[-7.56,0.7,22.31]],[[10.6,0.7,23],[10.44,0.7,23.69],[10,0.7,24.25],[9.36,0.7,24.56],[8.64,0.7,24.56],[8,0.7,24.25],[7.56,0.7,23.69],[7.4,0.7,23],[7.56,0.7,22.31],[8,0.7,21.75],[8.64,0.7,21.44],[9.36,0.7,21.44],[10,0.7,21.75],[10.44,0.7,22.31]],[[-7.4,0.7,35],[-7.56,0.7,35.69],[-8,0.7,36.25],[-8.64,0.7,36.56],[-9.36,0.7,36.56],[-10,0.7,36.25],[-10.44,0.7,35.69],[-10.6,0.7,35],[-10.44,0.7,34.31],[-10,0.7,33.75],[-9.36,0.7,33.44],[-8.64,0.7,33.44],[-8,0.7,33.75],[-7.56,0.7,34.31]],[[10.6,0.7,35],[10.44,0.7,35.69],[10,0.7,36.25],[9.36,0.7,36.56],[8.64,0.7,36.56],[8,0.7,36.25],[7.56,0.7,35.69],[7.4,0.7,35],[7.56,0.7,34.31],[8,0.7,33.75],[8.64,0.7,33.44],[9.36,0.7,33.44],[10,0.7,33.75],[10.44,0.7,34.31]],[[-7.4,0.7,47],[-7.56,0.7,47.69],[-8,0.7,48.25],[-8.64,0.7,48.56],[-9.36,0.7,48.56],[-10,0.7,48.25],[-10.44,0.7,47.69],[-10.6,0.7,47],[-10.44,0.7,46.31],[-10,0.7,45.75],[-9.36,0.7,45.44],[-8.64,0.7,45.44],[-8,0.7,45.75],[-7.56,0.7,46.31]],[[10.6,0.7,47],[10.44,0.7,47.69],[10,0.7,48.25],[9.36,0.7,48.56],[8.64,0.7,48.56],[8,0.7,48.25],[7.56,0.7,47.69],[7.4,0.7,47],[7.56,0.7,46.31],[8,0.7,45.75],[8.64,0.7,45.44],[9.36,0.7,45.44],[10,0.7,45.75],[10.44,0.7,46.31]]],"pegs":[],"turned":true},{"v":[[-1.5,23.5,0],[-1.5,9.7,0],[1.5,9.7,0],[1.5,23.5,0],[-1.5,23.5,9.5],[-1.5,9.7,9.5],[1.5,9.7,9.5],[1.5,23.5,9.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":1,"move":[0,0,50],"turned":true},{"v":[[-1.5,23.5,9.5],[-1.5,19,9.5],[-1.5,19,24],[-1.5,26.5,34.5],[-1.5,31,36.7],[-1.5,37,35.5],[-1.5,40.8,31],[-1.5,41,26],[-1.5,38.5,21],[1.5,23.5,9.5],[1.5,19,9.5],[1.5,19,24],[1.5,26.5,34.5],[1.5,31,36.7],[1.5,37,35.5],[1.5,40.8,31],[1.5,41,26],[1.5,38.5,21]],"f":[[0,1,2,3,4,5,6,7,8],[9,10,11,12,13,14,15,16,17],[0,1,10,9],[1,2,11,10],[2,3,12,11],[3,4,13,12],[4,5,14,13],[5,6,15,14],[6,7,16,15],[7,8,17,16],[8,0,9,17]],"lines":[],"tone":"mid","step":1,"move":[0,0,50],"holes":[[[1.5,29.1,28.2],[1.5,29.46,29.76],[1.5,30.46,31.01],[1.5,31.9,31.71],[1.5,33.5,31.71],[1.5,34.94,31.01],[1.5,35.94,29.76],[1.5,36.3,28.2],[1.5,35.94,26.64],[1.5,34.94,25.39],[1.5,33.5,24.69],[1.5,31.9,24.69],[1.5,30.46,25.39],[1.5,29.46,26.64]]],"pegs":[],"turned":true},{"v":[[-18,18.1,12.5],[-18,0.8,12.5],[18,0.8,12.5],[18,18.1,12.5],[-18,18.1,50],[-18,0.8,50],[18,0.8,50],[18,18.1,50]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[18,14.1,12.5],"b":[18,14.1,50],"n":[1,0,0]},{"a":[18,10.1,12.5],"b":[18,10.1,50],"n":[1,0,0]},{"a":[18,6.1,12.5],"b":[18,6.1,50],"n":[1,0,0]},{"a":[18,2.1,12.5],"b":[18,2.1,50],"n":[1,0,0]},{"a":[-14,-0.8,12.5],"b":[-14,-0.8,50],"n":[0,1,0]},{"a":[-10,-0.8,12.5],"b":[-10,-0.8,50],"n":[0,1,0]},{"a":[-6,-0.8,12.5],"b":[-6,-0.8,50],"n":[0,1,0]},{"a":[-2,-0.8,12.5],"b":[-2,-0.8,50],"n":[0,1,0]},{"a":[2,-0.8,12.5],"b":[2,-0.8,50],"n":[0,1,0]},{"a":[6,-0.8,12.5],"b":[6,-0.8,50],"n":[0,1,0]},{"a":[10,-0.8,12.5],"b":[10,-0.8,50],"n":[0,1,0]},{"a":[14,-0.8,12.5],"b":[14,-0.8,50],"n":[0,1,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true,"turned":true},{"v":[[-18,-0.8,12.5],[-18,-18.1,12.5],[18,-18.1,12.5],[18,-0.8,12.5],[-18,-0.8,50],[-18,-18.1,50],[18,-18.1,50],[18,-0.8,50]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[18,-4.8,12.5],"b":[18,-4.8,50],"n":[1,0,0]},{"a":[18,-8.8,12.5],"b":[18,-8.8,50],"n":[1,0,0]},{"a":[18,-12.8,12.5],"b":[18,-12.8,50],"n":[1,0,0]},{"a":[18,-16.8,12.5],"b":[18,-16.8,50],"n":[1,0,0]},{"a":[-14,18.1,12.5],"b":[-14,18.1,50],"n":[0,1,0]},{"a":[-10,18.1,12.5],"b":[-10,18.1,50],"n":[0,1,0]},{"a":[-6,18.1,12.5],"b":[-6,18.1,50],"n":[0,1,0]},{"a":[-2,18.1,12.5],"b":[-2,18.1,50],"n":[0,1,0]},{"a":[2,18.1,12.5],"b":[2,18.1,50],"n":[0,1,0]},{"a":[6,18.1,12.5],"b":[6,18.1,50],"n":[0,1,0]},{"a":[10,18.1,12.5],"b":[10,18.1,50],"n":[0,1,0]},{"a":[14,18.1,12.5],"b":[14,18.1,50],"n":[0,1,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true,"turned":true},{"v":[[-18,18.1,50],[-18,-18.1,50],[18,-18.1,50],[18,18.1,50],[-18,18.1,112],[-18,-18.1,112],[18,-18.1,112],[18,18.1,112]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[18,14.1,50],"b":[18,14.1,112],"n":[1,0,0]},{"a":[18,10.1,50],"b":[18,10.1,112],"n":[1,0,0]},{"a":[18,6.1,50],"b":[18,6.1,112],"n":[1,0,0]},{"a":[18,2.1,50],"b":[18,2.1,112],"n":[1,0,0]},{"a":[18,-1.9,50],"b":[18,-1.9,112],"n":[1,0,0]},{"a":[18,-5.9,50],"b":[18,-5.9,112],"n":[1,0,0]},{"a":[18,-9.9,50],"b":[18,-9.9,112],"n":[1,0,0]},{"a":[18,-13.9,50],"b":[18,-13.9,112],"n":[1,0,0]},{"a":[-14,18.1,50],"b":[-14,18.1,112],"n":[0,1,0]},{"a":[-10,18.1,50],"b":[-10,18.1,112],"n":[0,1,0]},{"a":[-6,18.1,50],"b":[-6,18.1,112],"n":[0,1,0]},{"a":[-2,18.1,50],"b":[-2,18.1,112],"n":[0,1,0]},{"a":[2,18.1,50],"b":[2,18.1,112],"n":[0,1,0]},{"a":[6,18.1,50],"b":[6,18.1,112],"n":[0,1,0]},{"a":[10,18.1,50],"b":[10,18.1,112],"n":[0,1,0]},{"a":[14,18.1,50],"b":[14,18.1,112],"n":[0,1,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true,"turned":true},{"v":[[-7.8,18.1,23],[-8.15,18.1,23.85],[-9,18.1,24.2],[-9.85,18.1,23.85],[-10.2,18.1,23],[-9.85,18.1,22.15],[-9,18.1,21.8],[-8.15,18.1,22.15],[-7.8,-18.1,23],[-8.15,-18.1,23.85],[-9,-18.1,24.2],[-9.85,-18.1,23.85],[-10.2,-18.1,23],[-9.85,-18.1,22.15],[-9,-18.1,21.8],[-8.15,-18.1,22.15]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"inner":true,"turned":true},{"v":[[-7.7,-18.1,23],[-7.95,-18.1,23.76],[-8.6,-18.1,24.24],[-9.4,-18.1,24.24],[-10.05,-18.1,23.76],[-10.3,-18.1,23],[-10.05,-18.1,22.24],[-9.4,-18.1,21.76],[-8.6,-18.1,21.76],[-7.95,-18.1,22.24],[-7.7,-18.9,23],[-7.95,-18.9,23.76],[-8.6,-18.9,24.24],[-9.4,-18.9,24.24],[-10.05,-18.9,23.76],[-10.3,-18.9,23],[-10.05,-18.9,22.24],[-9.4,-18.9,21.76],[-8.6,-18.9,21.76],[-7.95,-18.9,22.24]],"f":[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[0,1,11,10],[1,2,12,11],[2,3,13,12],[3,4,14,13],[4,5,15,14],[5,6,16,15],[6,7,17,16],[7,8,18,17],[8,9,19,18],[9,0,10,19]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"turned":true},{"v":[[10.2,18.1,23],[9.85,18.1,23.85],[9,18.1,24.2],[8.15,18.1,23.85],[7.8,18.1,23],[8.15,18.1,22.15],[9,18.1,21.8],[9.85,18.1,22.15],[10.2,-18.1,23],[9.85,-18.1,23.85],[9,-18.1,24.2],[8.15,-18.1,23.85],[7.8,-18.1,23],[8.15,-18.1,22.15],[9,-18.1,21.8],[9.85,-18.1,22.15]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"inner":true,"turned":true},{"v":[[10.3,-18.1,23],[10.05,-18.1,23.76],[9.4,-18.1,24.24],[8.6,-18.1,24.24],[7.95,-18.1,23.76],[7.7,-18.1,23],[7.95,-18.1,22.24],[8.6,-18.1,21.76],[9.4,-18.1,21.76],[10.05,-18.1,22.24],[10.3,-18.9,23],[10.05,-18.9,23.76],[9.4,-18.9,24.24],[8.6,-18.9,24.24],[7.95,-18.9,23.76],[7.7,-18.9,23],[7.95,-18.9,22.24],[8.6,-18.9,21.76],[9.4,-18.9,21.76],[10.05,-18.9,22.24]],"f":[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[0,1,11,10],[1,2,12,11],[2,3,13,12],[3,4,14,13],[4,5,15,14],[5,6,16,15],[6,7,17,16],[7,8,18,17],[8,9,19,18],[9,0,10,19]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"turned":true},{"v":[[-7.8,18.1,35],[-8.15,18.1,35.85],[-9,18.1,36.2],[-9.85,18.1,35.85],[-10.2,18.1,35],[-9.85,18.1,34.15],[-9,18.1,33.8],[-8.15,18.1,34.15],[-7.8,-18.1,35],[-8.15,-18.1,35.85],[-9,-18.1,36.2],[-9.85,-18.1,35.85],[-10.2,-18.1,35],[-9.85,-18.1,34.15],[-9,-18.1,33.8],[-8.15,-18.1,34.15]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"inner":true,"turned":true},{"v":[[-7.7,-18.1,35],[-7.95,-18.1,35.76],[-8.6,-18.1,36.24],[-9.4,-18.1,36.24],[-10.05,-18.1,35.76],[-10.3,-18.1,35],[-10.05,-18.1,34.24],[-9.4,-18.1,33.76],[-8.6,-18.1,33.76],[-7.95,-18.1,34.24],[-7.7,-18.9,35],[-7.95,-18.9,35.76],[-8.6,-18.9,36.24],[-9.4,-18.9,36.24],[-10.05,-18.9,35.76],[-10.3,-18.9,35],[-10.05,-18.9,34.24],[-9.4,-18.9,33.76],[-8.6,-18.9,33.76],[-7.95,-18.9,34.24]],"f":[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[0,1,11,10],[1,2,12,11],[2,3,13,12],[3,4,14,13],[4,5,15,14],[5,6,16,15],[6,7,17,16],[7,8,18,17],[8,9,19,18],[9,0,10,19]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"turned":true},{"v":[[10.2,18.1,35],[9.85,18.1,35.85],[9,18.1,36.2],[8.15,18.1,35.85],[7.8,18.1,35],[8.15,18.1,34.15],[9,18.1,33.8],[9.85,18.1,34.15],[10.2,-18.1,35],[9.85,-18.1,35.85],[9,-18.1,36.2],[8.15,-18.1,35.85],[7.8,-18.1,35],[8.15,-18.1,34.15],[9,-18.1,33.8],[9.85,-18.1,34.15]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"inner":true,"turned":true},{"v":[[10.3,-18.1,35],[10.05,-18.1,35.76],[9.4,-18.1,36.24],[8.6,-18.1,36.24],[7.95,-18.1,35.76],[7.7,-18.1,35],[7.95,-18.1,34.24],[8.6,-18.1,33.76],[9.4,-18.1,33.76],[10.05,-18.1,34.24],[10.3,-18.9,35],[10.05,-18.9,35.76],[9.4,-18.9,36.24],[8.6,-18.9,36.24],[7.95,-18.9,35.76],[7.7,-18.9,35],[7.95,-18.9,34.24],[8.6,-18.9,33.76],[9.4,-18.9,33.76],[10.05,-18.9,34.24]],"f":[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[0,1,11,10],[1,2,12,11],[2,3,13,12],[3,4,14,13],[4,5,15,14],[5,6,16,15],[6,7,17,16],[7,8,18,17],[8,9,19,18],[9,0,10,19]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"turned":true},{"v":[[-7.8,18.1,47],[-8.15,18.1,47.85],[-9,18.1,48.2],[-9.85,18.1,47.85],[-10.2,18.1,47],[-9.85,18.1,46.15],[-9,18.1,45.8],[-8.15,18.1,46.15],[-7.8,-18.1,47],[-8.15,-18.1,47.85],[-9,-18.1,48.2],[-9.85,-18.1,47.85],[-10.2,-18.1,47],[-9.85,-18.1,46.15],[-9,-18.1,45.8],[-8.15,-18.1,46.15]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"inner":true,"turned":true},{"v":[[-7.7,-18.1,47],[-7.95,-18.1,47.76],[-8.6,-18.1,48.24],[-9.4,-18.1,48.24],[-10.05,-18.1,47.76],[-10.3,-18.1,47],[-10.05,-18.1,46.24],[-9.4,-18.1,45.76],[-8.6,-18.1,45.76],[-7.95,-18.1,46.24],[-7.7,-18.9,47],[-7.95,-18.9,47.76],[-8.6,-18.9,48.24],[-9.4,-18.9,48.24],[-10.05,-18.9,47.76],[-10.3,-18.9,47],[-10.05,-18.9,46.24],[-9.4,-18.9,45.76],[-8.6,-18.9,45.76],[-7.95,-18.9,46.24]],"f":[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[0,1,11,10],[1,2,12,11],[2,3,13,12],[3,4,14,13],[4,5,15,14],[5,6,16,15],[6,7,17,16],[7,8,18,17],[8,9,19,18],[9,0,10,19]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"turned":true},{"v":[[10.2,18.1,47],[9.85,18.1,47.85],[9,18.1,48.2],[8.15,18.1,47.85],[7.8,18.1,47],[8.15,18.1,46.15],[9,18.1,45.8],[9.85,18.1,46.15],[10.2,-18.1,47],[9.85,-18.1,47.85],[9,-18.1,48.2],[8.15,-18.1,47.85],[7.8,-18.1,47],[8.15,-18.1,46.15],[9,-18.1,45.8],[9.85,-18.1,46.15]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"inner":true,"turned":true},{"v":[[10.3,-18.1,47],[10.05,-18.1,47.76],[9.4,-18.1,48.24],[8.6,-18.1,48.24],[7.95,-18.1,47.76],[7.7,-18.1,47],[7.95,-18.1,46.24],[8.6,-18.1,45.76],[9.4,-18.1,45.76],[10.05,-18.1,46.24],[10.3,-18.9,47],[10.05,-18.9,47.76],[9.4,-18.9,48.24],[8.6,-18.9,48.24],[7.95,-18.9,47.76],[7.7,-18.9,47],[7.95,-18.9,46.24],[8.6,-18.9,45.76],[9.4,-18.9,45.76],[10.05,-18.9,46.24]],"f":[[0,1,2,3,4,5,6,7,8,9],[10,11,12,13,14,15,16,17,18,19],[0,1,11,10],[1,2,12,11],[2,3,13,12],[3,4,14,13],[4,5,15,14],[5,6,16,15],[6,7,17,16],[7,8,18,17],[8,9,19,18],[9,0,10,19]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"turned":true},{"v":[[-18.1,-18,138],[18.1,-18,138],[18.1,18,138],[-18.1,18,138],[-18.1,-18,176.5],[18.1,-18,176.5],[18.1,18,176.5],[-18.1,18,176.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-14.1,18,138],"b":[-14.1,18,176.5],"n":[0,1,0]},{"a":[-10.1,18,138],"b":[-10.1,18,176.5],"n":[0,1,0]},{"a":[-6.1,18,138],"b":[-6.1,18,176.5],"n":[0,1,0]},{"a":[-2.1,18,138],"b":[-2.1,18,176.5],"n":[0,1,0]},{"a":[1.9,18,138],"b":[1.9,18,176.5],"n":[0,1,0]},{"a":[5.9,18,138],"b":[5.9,18,176.5],"n":[0,1,0]},{"a":[9.9,18,138],"b":[9.9,18,176.5],"n":[0,1,0]},{"a":[13.9,18,138],"b":[13.9,18,176.5],"n":[0,1,0]},{"a":[18.1,-14,138],"b":[18.1,-14,176.5],"n":[1,0,0]},{"a":[18.1,-10,138],"b":[18.1,-10,176.5],"n":[1,0,0]},{"a":[18.1,-6,138],"b":[18.1,-6,176.5],"n":[1,0,0]},{"a":[18.1,-2,138],"b":[18.1,-2,176.5],"n":[1,0,0]},{"a":[18.1,2,138],"b":[18.1,2,176.5],"n":[1,0,0]},{"a":[18.1,6,138],"b":[18.1,6,176.5],"n":[1,0,0]},{"a":[18.1,10,138],"b":[18.1,10,176.5],"n":[1,0,0]},{"a":[18.1,14,138],"b":[18.1,14,176.5],"n":[1,0,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true},{"v":[[-35,-18,176.5],[35,-18,176.5],[35,18,176.5],[-35,18,176.5],[-35,-18,177],[35,-18,177],[35,18,177],[-35,18,177]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-31,18,176.5],"b":[-31,18,177],"n":[0,1,0]},{"a":[-27,18,176.5],"b":[-27,18,177],"n":[0,1,0]},{"a":[-23,18,176.5],"b":[-23,18,177],"n":[0,1,0]},{"a":[-19,18,176.5],"b":[-19,18,177],"n":[0,1,0]},{"a":[-15,18,176.5],"b":[-15,18,177],"n":[0,1,0]},{"a":[-11,18,176.5],"b":[-11,18,177],"n":[0,1,0]},{"a":[-7,18,176.5],"b":[-7,18,177],"n":[0,1,0]},{"a":[-3,18,176.5],"b":[-3,18,177],"n":[0,1,0]},{"a":[1,18,176.5],"b":[1,18,177],"n":[0,1,0]},{"a":[5,18,176.5],"b":[5,18,177],"n":[0,1,0]},{"a":[9,18,176.5],"b":[9,18,177],"n":[0,1,0]},{"a":[13,18,176.5],"b":[13,18,177],"n":[0,1,0]},{"a":[17,18,176.5],"b":[17,18,177],"n":[0,1,0]},{"a":[21,18,176.5],"b":[21,18,177],"n":[0,1,0]},{"a":[25,18,176.5],"b":[25,18,177],"n":[0,1,0]},{"a":[29,18,176.5],"b":[29,18,177],"n":[0,1,0]},{"a":[33,18,176.5],"b":[33,18,177],"n":[0,1,0]},{"a":[35,-14,176.5],"b":[35,-14,177],"n":[1,0,0]},{"a":[35,-10,176.5],"b":[35,-10,177],"n":[1,0,0]},{"a":[35,-6,176.5],"b":[35,-6,177],"n":[1,0,0]},{"a":[35,-2,176.5],"b":[35,-2,177],"n":[1,0,0]},{"a":[35,2,176.5],"b":[35,2,177],"n":[1,0,0]},{"a":[35,6,176.5],"b":[35,6,177],"n":[1,0,0]},{"a":[35,10,176.5],"b":[35,10,177],"n":[1,0,0]},{"a":[35,14,176.5],"b":[35,14,177],"n":[1,0,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true},{"v":[[-35,-18,177],[-18,-18,177],[-18,18,177],[-35,18,177],[-35,-18,222],[-18,-18,222],[-18,18,222],[-35,18,222]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-31,18,177],"b":[-31,18,222],"n":[0,1,0]},{"a":[-27,18,177],"b":[-27,18,222],"n":[0,1,0]},{"a":[-23,18,177],"b":[-23,18,222],"n":[0,1,0]},{"a":[-18,-14,177],"b":[-18,-14,222],"n":[1,0,0]},{"a":[-18,-10,177],"b":[-18,-10,222],"n":[1,0,0]},{"a":[-18,-6,177],"b":[-18,-6,222],"n":[1,0,0]},{"a":[-18,-2,177],"b":[-18,-2,222],"n":[1,0,0]},{"a":[-18,2,177],"b":[-18,2,222],"n":[1,0,0]},{"a":[-18,6,177],"b":[-18,6,222],"n":[1,0,0]},{"a":[-18,10,177],"b":[-18,10,222],"n":[1,0,0]},{"a":[-18,14,177],"b":[-18,14,222],"n":[1,0,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true},{"v":[[18,-18,177],[35,-18,177],[35,18,177],[18,18,177],[18,-18,222],[35,-18,222],[35,18,222],[18,18,222]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[22,18,177],"b":[22,18,222],"n":[0,1,0]},{"a":[26,18,177],"b":[26,18,222],"n":[0,1,0]},{"a":[30,18,177],"b":[30,18,222],"n":[0,1,0]},{"a":[35,-14,177],"b":[35,-14,222],"n":[1,0,0]},{"a":[35,-10,177],"b":[35,-10,222],"n":[1,0,0]},{"a":[35,-6,177],"b":[35,-6,222],"n":[1,0,0]},{"a":[35,-2,177],"b":[35,-2,222],"n":[1,0,0]},{"a":[35,2,177],"b":[35,2,222],"n":[1,0,0]},{"a":[35,6,177],"b":[35,6,222],"n":[1,0,0]},{"a":[35,10,177],"b":[35,10,222],"n":[1,0,0]},{"a":[35,14,177],"b":[35,14,222],"n":[1,0,0]}],"tone":"hi","step":2,"move":[0,0,60],"wood":true},{"v":[[-18.1,24.26,47.08],[-18.1,48.34,79.02],[-18.1,77.25,57.24],[-18.1,53.17,25.29],[-6.8,24.26,47.08],[-6.8,48.34,79.02],[-6.8,77.25,57.24],[-6.8,53.17,25.29]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":3,"move":[0,33.1,43.92],"wood":true,"turned":true},{"v":[[-5.2,24.26,47.08],[-5.2,48.34,79.02],[-5.2,77.25,57.24],[-5.2,53.17,25.29],[5.2,24.26,47.08],[5.2,48.34,79.02],[5.2,77.25,57.24],[5.2,53.17,25.29]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":3,"move":[0,33.1,43.92],"wood":true,"turned":true},{"v":[[6.8,24.26,47.08],[6.8,48.34,79.02],[6.8,77.25,57.24],[6.8,53.17,25.29],[18.1,24.26,47.08],[18.1,48.34,79.02],[18.1,77.25,57.24],[18.1,53.17,25.29]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":3,"move":[0,33.1,43.92],"wood":true,"holes":[[[18.1,37.1,50.99],[18.1,37.25,51.64],[18.1,37.67,52.16],[18.1,38.27,52.45],[18.1,38.94,52.45],[18.1,39.54,52.16],[18.1,39.95,51.64],[18.1,40.1,50.99],[18.1,39.95,50.34],[18.1,39.54,49.81],[18.1,38.94,49.52],[18.1,38.27,49.52],[18.1,37.67,49.81],[18.1,37.25,50.34]],[[18.1,41.37,49.18],[18.1,41.52,49.83],[18.1,41.94,50.35],[18.1,42.54,50.64],[18.1,43.21,50.64],[18.1,43.81,50.35],[18.1,44.22,49.83],[18.1,44.37,49.18],[18.1,44.22,48.53],[18.1,43.81,48],[18.1,43.21,47.71],[18.1,42.54,47.71],[18.1,41.94,48],[18.1,41.52,48.53]],[[18.1,45.64,47.37],[18.1,45.79,48.02],[18.1,46.21,48.54],[18.1,46.81,48.83],[18.1,47.48,48.83],[18.1,48.08,48.54],[18.1,48.5,48.02],[18.1,48.64,47.37],[18.1,48.5,46.72],[18.1,48.08,46.19],[18.1,47.48,45.9],[18.1,46.81,45.9],[18.1,46.21,46.19],[18.1,45.79,46.72]],[[18.1,49.91,45.56],[18.1,50.06,46.21],[18.1,50.48,46.73],[18.1,51.08,47.02],[18.1,51.75,47.02],[18.1,52.35,46.73],[18.1,52.77,46.21],[18.1,52.91,45.56],[18.1,52.77,44.91],[18.1,52.35,44.38],[18.1,51.75,44.1],[18.1,51.08,44.1],[18.1,50.48,44.38],[18.1,50.06,44.91]],[[18.1,54.19,43.75],[18.1,54.33,44.4],[18.1,54.75,44.92],[18.1,55.35,45.21],[18.1,56.02,45.21],[18.1,56.62,44.92],[18.1,57.04,44.4],[18.1,57.19,43.75],[18.1,57.04,43.1],[18.1,56.62,42.58],[18.1,56.02,42.29],[18.1,55.35,42.29],[18.1,54.75,42.58],[18.1,54.33,43.1]],[[18.1,41.31,56.58],[18.1,41.46,57.23],[18.1,41.88,57.75],[18.1,42.48,58.04],[18.1,43.15,58.04],[18.1,43.75,57.75],[18.1,44.17,57.23],[18.1,44.31,56.58],[18.1,44.17,55.93],[18.1,43.75,55.4],[18.1,43.15,55.11],[18.1,42.48,55.11],[18.1,41.88,55.4],[18.1,41.46,55.93]],[[18.1,45.59,54.77],[18.1,45.73,55.42],[18.1,46.15,55.94],[18.1,46.75,56.23],[18.1,47.42,56.23],[18.1,48.02,55.94],[18.1,48.44,55.42],[18.1,48.59,54.77],[18.1,48.44,54.12],[18.1,48.02,53.59],[18.1,47.42,53.31],[18.1,46.75,53.31],[18.1,46.15,53.59],[18.1,45.73,54.12]],[[18.1,49.86,52.96],[18.1,50,53.61],[18.1,50.42,54.13],[18.1,51.02,54.42],[18.1,51.69,54.42],[18.1,52.29,54.13],[18.1,52.71,53.61],[18.1,52.86,52.96],[18.1,52.71,52.31],[18.1,52.29,51.78],[18.1,51.69,51.5],[18.1,51.02,51.5],[18.1,50.42,51.78],[18.1,50,52.31]],[[18.1,54.13,51.15],[18.1,54.28,51.8],[18.1,54.69,52.32],[18.1,55.29,52.61],[18.1,55.96,52.61],[18.1,56.56,52.32],[18.1,56.98,51.8],[18.1,57.13,51.15],[18.1,56.98,50.5],[18.1,56.56,49.98],[18.1,55.96,49.69],[18.1,55.29,49.69],[18.1,54.69,49.98],[18.1,54.28,50.5]],[[18.1,58.4,49.34],[18.1,58.55,49.99],[18.1,58.96,50.51],[18.1,59.56,50.8],[18.1,60.23,50.8],[18.1,60.83,50.51],[18.1,61.25,49.99],[18.1,61.4,49.34],[18.1,61.25,48.69],[18.1,60.83,48.17],[18.1,60.23,47.88],[18.1,59.56,47.88],[18.1,58.96,48.17],[18.1,58.55,48.69]],[[18.1,45.53,62.17],[18.1,45.68,62.82],[18.1,46.09,63.34],[18.1,46.69,63.63],[18.1,47.36,63.63],[18.1,47.96,63.34],[18.1,48.38,62.82],[18.1,48.53,62.17],[18.1,48.38,61.52],[18.1,47.96,60.99],[18.1,47.36,60.71],[18.1,46.69,60.71],[18.1,46.09,60.99],[18.1,45.68,61.52]],[[18.1,49.8,60.36],[18.1,49.95,61.01],[18.1,50.36,61.53],[18.1,50.96,61.82],[18.1,51.63,61.82],[18.1,52.23,61.53],[18.1,52.65,61.01],[18.1,52.8,60.36],[18.1,52.65,59.71],[18.1,52.23,59.19],[18.1,51.63,58.9],[18.1,50.96,58.9],[18.1,50.36,59.19],[18.1,49.95,59.71]],[[18.1,54.07,58.55],[18.1,54.22,59.2],[18.1,54.63,59.72],[18.1,55.24,60.01],[18.1,55.9,60.01],[18.1,56.5,59.72],[18.1,56.92,59.2],[18.1,57.07,58.55],[18.1,56.92,57.9],[18.1,56.5,57.38],[18.1,55.9,57.09],[18.1,55.24,57.09],[18.1,54.63,57.38],[18.1,54.22,57.9]],[[18.1,58.34,56.74],[18.1,58.49,57.39],[18.1,58.9,57.91],[18.1,59.51,58.2],[18.1,60.17,58.2],[18.1,60.78,57.91],[18.1,61.19,57.39],[18.1,61.34,56.74],[18.1,61.19,56.09],[18.1,60.78,55.57],[18.1,60.17,55.28],[18.1,59.51,55.28],[18.1,58.9,55.57],[18.1,58.49,56.09]],[[18.1,62.61,54.93],[18.1,62.76,55.58],[18.1,63.18,56.1],[18.1,63.78,56.39],[18.1,64.44,56.39],[18.1,65.05,56.1],[18.1,65.46,55.58],[18.1,65.61,54.93],[18.1,65.46,54.28],[18.1,65.05,53.76],[18.1,64.44,53.47],[18.1,63.78,53.47],[18.1,63.18,53.76],[18.1,62.76,54.28]]],"pegs":[[[18.1,37.75,50.99],[18.1,37.84,51.36],[18.1,38.07,51.65],[18.1,38.41,51.82],[18.1,38.79,51.82],[18.1,39.13,51.65],[18.1,39.37,51.36],[18.1,39.45,50.99],[18.1,39.37,50.62],[18.1,39.13,50.32],[18.1,38.79,50.16],[18.1,38.41,50.16],[18.1,38.07,50.32],[18.1,37.84,50.62]],[[18.1,42.02,49.18],[18.1,42.11,49.55],[18.1,42.34,49.84],[18.1,42.68,50.01],[18.1,43.06,50.01],[18.1,43.4,49.84],[18.1,43.64,49.55],[18.1,43.72,49.18],[18.1,43.64,48.81],[18.1,43.4,48.51],[18.1,43.06,48.35],[18.1,42.68,48.35],[18.1,42.34,48.51],[18.1,42.11,48.81]],[[18.1,46.29,47.37],[18.1,46.38,47.74],[18.1,46.61,48.03],[18.1,46.95,48.2],[18.1,47.33,48.2],[18.1,47.67,48.03],[18.1,47.91,47.74],[18.1,47.99,47.37],[18.1,47.91,47],[18.1,47.67,46.7],[18.1,47.33,46.54],[18.1,46.95,46.54],[18.1,46.61,46.7],[18.1,46.38,47]],[[18.1,50.56,45.56],[18.1,50.65,45.93],[18.1,50.88,46.22],[18.1,51.23,46.39],[18.1,51.6,46.39],[18.1,51.94,46.22],[18.1,52.18,45.93],[18.1,52.26,45.56],[18.1,52.18,45.19],[18.1,51.94,44.89],[18.1,51.6,44.73],[18.1,51.23,44.73],[18.1,50.88,44.89],[18.1,50.65,45.19]],[[18.1,54.84,43.75],[18.1,54.92,44.12],[18.1,55.16,44.41],[18.1,55.5,44.58],[18.1,55.87,44.58],[18.1,56.22,44.41],[18.1,56.45,44.12],[18.1,56.54,43.75],[18.1,56.45,43.38],[18.1,56.22,43.08],[18.1,55.87,42.92],[18.1,55.5,42.92],[18.1,55.16,43.08],[18.1,54.92,43.38]],[[18.1,41.96,56.58],[18.1,42.05,56.95],[18.1,42.28,57.24],[18.1,42.63,57.41],[18.1,43,57.41],[18.1,43.34,57.24],[18.1,43.58,56.95],[18.1,43.66,56.58],[18.1,43.58,56.21],[18.1,43.34,55.91],[18.1,43,55.75],[18.1,42.63,55.75],[18.1,42.28,55.91],[18.1,42.05,56.21]],[[18.1,46.24,54.77],[18.1,46.32,55.14],[18.1,46.56,55.43],[18.1,46.9,55.6],[18.1,47.27,55.6],[18.1,47.62,55.43],[18.1,47.85,55.14],[18.1,47.94,54.77],[18.1,47.85,54.4],[18.1,47.62,54.1],[18.1,47.27,53.94],[18.1,46.9,53.94],[18.1,46.56,54.1],[18.1,46.32,54.4]],[[18.1,50.51,52.96],[18.1,50.59,53.33],[18.1,50.83,53.62],[18.1,51.17,53.79],[18.1,51.55,53.79],[18.1,51.89,53.62],[18.1,52.12,53.33],[18.1,52.21,52.96],[18.1,52.12,52.59],[18.1,51.89,52.29],[18.1,51.55,52.13],[18.1,51.17,52.13],[18.1,50.83,52.29],[18.1,50.59,52.59]],[[18.1,54.78,51.15],[18.1,54.86,51.52],[18.1,55.1,51.81],[18.1,55.44,51.98],[18.1,55.82,51.98],[18.1,56.16,51.81],[18.1,56.39,51.52],[18.1,56.48,51.15],[18.1,56.39,50.78],[18.1,56.16,50.48],[18.1,55.82,50.32],[18.1,55.44,50.32],[18.1,55.1,50.48],[18.1,54.86,50.78]],[[18.1,59.05,49.34],[18.1,59.13,49.71],[18.1,59.37,50],[18.1,59.71,50.17],[18.1,60.09,50.17],[18.1,60.43,50],[18.1,60.66,49.71],[18.1,60.75,49.34],[18.1,60.66,48.97],[18.1,60.43,48.67],[18.1,60.09,48.51],[18.1,59.71,48.51],[18.1,59.37,48.67],[18.1,59.13,48.97]],[[18.1,46.18,62.17],[18.1,46.26,62.54],[18.1,46.5,62.83],[18.1,46.84,63],[18.1,47.22,63],[18.1,47.56,62.83],[18.1,47.79,62.54],[18.1,47.88,62.17],[18.1,47.79,61.8],[18.1,47.56,61.5],[18.1,47.22,61.34],[18.1,46.84,61.34],[18.1,46.5,61.5],[18.1,46.26,61.8]],[[18.1,50.45,60.36],[18.1,50.53,60.73],[18.1,50.77,61.02],[18.1,51.11,61.19],[18.1,51.49,61.19],[18.1,51.83,61.02],[18.1,52.06,60.73],[18.1,52.15,60.36],[18.1,52.06,59.99],[18.1,51.83,59.69],[18.1,51.49,59.53],[18.1,51.11,59.53],[18.1,50.77,59.69],[18.1,50.53,59.99]],[[18.1,54.72,58.55],[18.1,54.8,58.92],[18.1,55.04,59.21],[18.1,55.38,59.38],[18.1,55.76,59.38],[18.1,56.1,59.21],[18.1,56.33,58.92],[18.1,56.42,58.55],[18.1,56.33,58.18],[18.1,56.1,57.88],[18.1,55.76,57.72],[18.1,55.38,57.72],[18.1,55.04,57.88],[18.1,54.8,58.18]],[[18.1,58.99,56.74],[18.1,59.07,57.11],[18.1,59.31,57.4],[18.1,59.65,57.57],[18.1,60.03,57.57],[18.1,60.37,57.4],[18.1,60.61,57.11],[18.1,60.69,56.74],[18.1,60.61,56.37],[18.1,60.37,56.07],[18.1,60.03,55.91],[18.1,59.65,55.91],[18.1,59.31,56.07],[18.1,59.07,56.37]],[[18.1,63.26,54.93],[18.1,63.34,55.3],[18.1,63.58,55.59],[18.1,63.92,55.76],[18.1,64.3,55.76],[18.1,64.64,55.59],[18.1,64.88,55.3],[18.1,64.96,54.93],[18.1,64.88,54.56],[18.1,64.64,54.26],[18.1,64.3,54.1],[18.1,63.92,54.1],[18.1,63.58,54.26],[18.1,63.34,54.56]]],"turned":true},{"v":[[-18.1,48.34,79.02],[-18.1,96.48,142.92],[-18.1,125.39,121.13],[-18.1,77.25,57.24],[18.1,48.34,79.02],[18.1,96.48,142.92],[18.1,125.39,121.13],[18.1,77.25,57.24]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[18.1,51.61,76.56],"b":[18.1,99.76,140.45],"n":[1,0,0]},{"a":[18.1,55.2,73.85],"b":[18.1,103.35,137.74],"n":[1,0,0]},{"a":[18.1,58.8,71.14],"b":[18.1,106.94,135.03],"n":[1,0,0]},{"a":[18.1,62.39,68.43],"b":[18.1,110.54,132.32],"n":[1,0,0]},{"a":[18.1,65.99,65.72],"b":[18.1,114.13,129.62],"n":[1,0,0]},{"a":[18.1,69.58,63.02],"b":[18.1,117.72,126.91],"n":[1,0,0]},{"a":[18.1,73.17,60.31],"b":[18.1,121.32,124.2],"n":[1,0,0]}],"tone":"hi","step":3,"move":[0,33.1,43.92],"wood":true,"turned":true},{"v":[[-6.8,26.95,32.53],[-6.8,30.34,45.01],[-6.8,51.4,72.96],[-6.8,70.57,58.51],[-6.8,49.51,30.56],[-6.8,38.45,23.87],[-6.8,33.7,21.06],[-6.8,28.37,22.45],[-6.8,25.56,27.2],[-5.2,26.95,32.53],[-5.2,30.34,45.01],[-5.2,51.4,72.96],[-5.2,70.57,58.51],[-5.2,49.51,30.56],[-5.2,38.45,23.87],[-5.2,33.7,21.06],[-5.2,28.37,22.45],[-5.2,25.56,27.2]],"f":[[0,1,2,3,4,5,6,7,8],[9,10,11,12,13,14,15,16,17],[0,1,10,9],[1,2,11,10],[2,3,12,11],[3,4,13,12],[4,5,14,13],[5,6,15,14],[6,7,16,15],[7,8,17,16],[8,0,9,17]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"holes":[[[-5.2,29.1,28.2],[-5.2,29.46,29.76],[-5.2,30.46,31.01],[-5.2,31.9,31.71],[-5.2,33.5,31.71],[-5.2,34.94,31.01],[-5.2,35.94,29.76],[-5.2,36.3,28.2],[-5.2,35.94,26.64],[-5.2,34.94,25.39],[-5.2,33.5,24.69],[-5.2,31.9,24.69],[-5.2,30.46,25.39],[-5.2,29.46,26.64]]],"pegs":[],"turned":true},{"v":[[5.2,26.95,32.53],[5.2,30.34,45.01],[5.2,51.4,72.96],[5.2,70.57,58.51],[5.2,49.51,30.56],[5.2,38.45,23.87],[5.2,33.7,21.06],[5.2,28.37,22.45],[5.2,25.56,27.2],[6.8,26.95,32.53],[6.8,30.34,45.01],[6.8,51.4,72.96],[6.8,70.57,58.51],[6.8,49.51,30.56],[6.8,38.45,23.87],[6.8,33.7,21.06],[6.8,28.37,22.45],[6.8,25.56,27.2]],"f":[[0,1,2,3,4,5,6,7,8],[9,10,11,12,13,14,15,16,17],[0,1,10,9],[1,2,11,10],[2,3,12,11],[3,4,13,12],[4,5,14,13],[5,6,15,14],[6,7,16,15],[7,8,17,16],[8,0,9,17]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"holes":[[[6.8,29.1,28.2],[6.8,29.46,29.76],[6.8,30.46,31.01],[6.8,31.9,31.71],[6.8,33.5,31.71],[6.8,34.94,31.01],[6.8,35.94,29.76],[6.8,36.3,28.2],[6.8,35.94,26.64],[6.8,34.94,25.39],[6.8,33.5,24.69],[6.8,31.9,24.69],[6.8,30.46,25.39],[6.8,29.46,26.64]]],"pegs":[],"turned":true},{"v":[[-18.1,37.7,50.99],[-18.1,37.97,51.62],[-18.1,38.6,51.89],[-18.1,39.24,51.62],[-18.1,39.5,50.99],[-18.1,39.24,50.35],[-18.1,38.6,50.09],[-18.1,37.97,50.35],[18.1,37.7,50.99],[18.1,37.97,51.62],[18.1,38.6,51.89],[18.1,39.24,51.62],[18.1,39.5,50.99],[18.1,39.24,50.35],[18.1,38.6,50.09],[18.1,37.97,50.35]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,41.97,49.18],[-18.1,42.24,49.81],[-18.1,42.87,50.08],[-18.1,43.51,49.81],[-18.1,43.77,49.18],[-18.1,43.51,48.54],[-18.1,42.87,48.28],[-18.1,42.24,48.54],[18.1,41.97,49.18],[18.1,42.24,49.81],[18.1,42.87,50.08],[18.1,43.51,49.81],[18.1,43.77,49.18],[18.1,43.51,48.54],[18.1,42.87,48.28],[18.1,42.24,48.54]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,46.24,47.37],[-18.1,46.51,48],[-18.1,47.14,48.27],[-18.1,47.78,48],[-18.1,48.04,47.37],[-18.1,47.78,46.73],[-18.1,47.14,46.47],[-18.1,46.51,46.73],[18.1,46.24,47.37],[18.1,46.51,48],[18.1,47.14,48.27],[18.1,47.78,48],[18.1,48.04,47.37],[18.1,47.78,46.73],[18.1,47.14,46.47],[18.1,46.51,46.73]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,50.51,45.56],[-18.1,50.78,46.19],[-18.1,51.41,46.46],[-18.1,52.05,46.19],[-18.1,52.31,45.56],[-18.1,52.05,44.92],[-18.1,51.41,44.66],[-18.1,50.78,44.92],[18.1,50.51,45.56],[18.1,50.78,46.19],[18.1,51.41,46.46],[18.1,52.05,46.19],[18.1,52.31,45.56],[18.1,52.05,44.92],[18.1,51.41,44.66],[18.1,50.78,44.92]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,54.79,43.75],[-18.1,55.05,44.38],[-18.1,55.69,44.65],[-18.1,56.32,44.38],[-18.1,56.59,43.75],[-18.1,56.32,43.11],[-18.1,55.69,42.85],[-18.1,55.05,43.11],[18.1,54.79,43.75],[18.1,55.05,44.38],[18.1,55.69,44.65],[18.1,56.32,44.38],[18.1,56.59,43.75],[18.1,56.32,43.11],[18.1,55.69,42.85],[18.1,55.05,43.11]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,41.91,56.58],[-18.1,42.18,57.21],[-18.1,42.81,57.48],[-18.1,43.45,57.21],[-18.1,43.71,56.58],[-18.1,43.45,55.94],[-18.1,42.81,55.68],[-18.1,42.18,55.94],[18.1,41.91,56.58],[18.1,42.18,57.21],[18.1,42.81,57.48],[18.1,43.45,57.21],[18.1,43.71,56.58],[18.1,43.45,55.94],[18.1,42.81,55.68],[18.1,42.18,55.94]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,46.19,54.77],[-18.1,46.45,55.4],[-18.1,47.09,55.67],[-18.1,47.72,55.4],[-18.1,47.99,54.77],[-18.1,47.72,54.13],[-18.1,47.09,53.87],[-18.1,46.45,54.13],[18.1,46.19,54.77],[18.1,46.45,55.4],[18.1,47.09,55.67],[18.1,47.72,55.4],[18.1,47.99,54.77],[18.1,47.72,54.13],[18.1,47.09,53.87],[18.1,46.45,54.13]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,50.46,52.96],[-18.1,50.72,53.59],[-18.1,51.36,53.86],[-18.1,51.99,53.59],[-18.1,52.26,52.96],[-18.1,51.99,52.32],[-18.1,51.36,52.06],[-18.1,50.72,52.32],[18.1,50.46,52.96],[18.1,50.72,53.59],[18.1,51.36,53.86],[18.1,51.99,53.59],[18.1,52.26,52.96],[18.1,51.99,52.32],[18.1,51.36,52.06],[18.1,50.72,52.32]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,54.73,51.15],[-18.1,54.99,51.78],[-18.1,55.63,52.05],[-18.1,56.26,51.78],[-18.1,56.53,51.15],[-18.1,56.26,50.51],[-18.1,55.63,50.25],[-18.1,54.99,50.51],[18.1,54.73,51.15],[18.1,54.99,51.78],[18.1,55.63,52.05],[18.1,56.26,51.78],[18.1,56.53,51.15],[18.1,56.26,50.51],[18.1,55.63,50.25],[18.1,54.99,50.51]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,59,49.34],[-18.1,59.26,49.97],[-18.1,59.9,50.24],[-18.1,60.53,49.97],[-18.1,60.8,49.34],[-18.1,60.53,48.7],[-18.1,59.9,48.44],[-18.1,59.26,48.7],[18.1,59,49.34],[18.1,59.26,49.97],[18.1,59.9,50.24],[18.1,60.53,49.97],[18.1,60.8,49.34],[18.1,60.53,48.7],[18.1,59.9,48.44],[18.1,59.26,48.7]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,46.13,62.17],[-18.1,46.39,62.8],[-18.1,47.03,63.07],[-18.1,47.66,62.8],[-18.1,47.93,62.17],[-18.1,47.66,61.53],[-18.1,47.03,61.27],[-18.1,46.39,61.53],[18.1,46.13,62.17],[18.1,46.39,62.8],[18.1,47.03,63.07],[18.1,47.66,62.8],[18.1,47.93,62.17],[18.1,47.66,61.53],[18.1,47.03,61.27],[18.1,46.39,61.53]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,50.4,60.36],[-18.1,50.66,60.99],[-18.1,51.3,61.26],[-18.1,51.93,60.99],[-18.1,52.2,60.36],[-18.1,51.93,59.72],[-18.1,51.3,59.46],[-18.1,50.66,59.72],[18.1,50.4,60.36],[18.1,50.66,60.99],[18.1,51.3,61.26],[18.1,51.93,60.99],[18.1,52.2,60.36],[18.1,51.93,59.72],[18.1,51.3,59.46],[18.1,50.66,59.72]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,54.67,58.55],[-18.1,54.93,59.18],[-18.1,55.57,59.45],[-18.1,56.21,59.18],[-18.1,56.47,58.55],[-18.1,56.21,57.91],[-18.1,55.57,57.65],[-18.1,54.93,57.91],[18.1,54.67,58.55],[18.1,54.93,59.18],[18.1,55.57,59.45],[18.1,56.21,59.18],[18.1,56.47,58.55],[18.1,56.21,57.91],[18.1,55.57,57.65],[18.1,54.93,57.91]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,58.94,56.74],[-18.1,59.2,57.37],[-18.1,59.84,57.64],[-18.1,60.48,57.37],[-18.1,60.74,56.74],[-18.1,60.48,56.1],[-18.1,59.84,55.84],[-18.1,59.2,56.1],[18.1,58.94,56.74],[18.1,59.2,57.37],[18.1,59.84,57.64],[18.1,60.48,57.37],[18.1,60.74,56.74],[18.1,60.48,56.1],[18.1,59.84,55.84],[18.1,59.2,56.1]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-18.1,63.21,54.93],[-18.1,63.47,55.57],[-18.1,64.11,55.83],[-18.1,64.75,55.57],[-18.1,65.01,54.93],[-18.1,64.75,54.29],[-18.1,64.11,54.03],[-18.1,63.47,54.29],[18.1,63.21,54.93],[18.1,63.47,55.57],[18.1,64.11,55.83],[18.1,64.75,55.57],[18.1,65.01,54.93],[18.1,64.75,54.29],[18.1,64.11,54.03],[18.1,63.47,54.29]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":3,"move":[0,33.1,43.92],"inner":true,"turned":true},{"v":[[-9.3,26.9,28.2],[-9.3,27.18,29.99],[-9.3,28.01,31.61],[-9.3,29.29,32.89],[-9.3,30.91,33.72],[-9.3,32.7,34],[-9.3,34.49,33.72],[-9.3,36.11,32.89],[-9.3,37.39,31.61],[-9.3,38.22,29.99],[-9.3,38.5,28.2],[-9.3,38.22,26.41],[-9.3,37.39,24.79],[-9.3,36.11,23.51],[-9.3,34.49,22.68],[-9.3,32.7,22.4],[-9.3,30.91,22.68],[-9.3,29.29,23.51],[-9.3,28.01,24.79],[-9.3,27.18,26.41],[-7.1,26.9,28.2],[-7.1,27.18,29.99],[-7.1,28.01,31.61],[-7.1,29.29,32.89],[-7.1,30.91,33.72],[-7.1,32.7,34],[-7.1,34.49,33.72],[-7.1,36.11,32.89],[-7.1,37.39,31.61],[-7.1,38.22,29.99],[-7.1,38.5,28.2],[-7.1,38.22,26.41],[-7.1,37.39,24.79],[-7.1,36.11,23.51],[-7.1,34.49,22.68],[-7.1,32.7,22.4],[-7.1,30.91,22.68],[-7.1,29.29,23.51],[-7.1,28.01,24.79],[-7.1,27.18,26.41]],"f":[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],[20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39],[0,1,21,20],[1,2,22,21],[2,3,23,22],[3,4,24,23],[4,5,25,24],[5,6,26,25],[6,7,27,26],[7,8,28,27],[8,9,29,28],[9,10,30,29],[10,11,31,30],[11,12,32,31],[12,13,33,32],[13,14,34,33],[14,15,35,34],[15,16,36,35],[16,17,37,36],[17,18,38,37],[18,19,39,38],[19,0,20,39]],"lines":[],"tone":"hi","step":3,"move":[80,0,0],"turned":true},{"v":[[-11.5,29.3,28.2],[-11.5,31,31.14],[-11.5,34.4,31.14],[-11.5,36.1,28.2],[-11.5,34.4,25.26],[-11.5,31,25.26],[-9.3,29.3,28.2],[-9.3,31,31.14],[-9.3,34.4,31.14],[-9.3,36.1,28.2],[-9.3,34.4,25.26],[-9.3,31,25.26]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"hi","step":3,"move":[80,0,0],"turned":true},{"v":[[7.1,26.9,28.2],[7.1,27.18,29.99],[7.1,28.01,31.61],[7.1,29.29,32.89],[7.1,30.91,33.72],[7.1,32.7,34],[7.1,34.49,33.72],[7.1,36.11,32.89],[7.1,37.39,31.61],[7.1,38.22,29.99],[7.1,38.5,28.2],[7.1,38.22,26.41],[7.1,37.39,24.79],[7.1,36.11,23.51],[7.1,34.49,22.68],[7.1,32.7,22.4],[7.1,30.91,22.68],[7.1,29.29,23.51],[7.1,28.01,24.79],[7.1,27.18,26.41],[9.3,26.9,28.2],[9.3,27.18,29.99],[9.3,28.01,31.61],[9.3,29.29,32.89],[9.3,30.91,33.72],[9.3,32.7,34],[9.3,34.49,33.72],[9.3,36.11,32.89],[9.3,37.39,31.61],[9.3,38.22,29.99],[9.3,38.5,28.2],[9.3,38.22,26.41],[9.3,37.39,24.79],[9.3,36.11,23.51],[9.3,34.49,22.68],[9.3,32.7,22.4],[9.3,30.91,22.68],[9.3,29.29,23.51],[9.3,28.01,24.79],[9.3,27.18,26.41]],"f":[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],[20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39],[0,1,21,20],[1,2,22,21],[2,3,23,22],[3,4,24,23],[4,5,25,24],[5,6,26,25],[6,7,27,26],[7,8,28,27],[8,9,29,28],[9,10,30,29],[10,11,31,30],[11,12,32,31],[12,13,33,32],[13,14,34,33],[14,15,35,34],[15,16,36,35],[16,17,37,36],[17,18,38,37],[18,19,39,38],[19,0,20,39]],"lines":[],"tone":"hi","step":3,"move":[80,0,0],"turned":true},{"v":[[9.3,29.3,28.2],[9.3,31,31.14],[9.3,34.4,31.14],[9.3,36.1,28.2],[9.3,34.4,25.26],[9.3,31,25.26],[11.5,29.3,28.2],[11.5,31,31.14],[11.5,34.4,31.14],[11.5,36.1,28.2],[11.5,34.4,25.26],[11.5,31,25.26]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"hi","step":3,"move":[80,0,0],"turned":true},{"v":[[-17.75,0.2,177],[17.75,0.2,177],[17.75,105,177],[-17.75,105,177],[-17.75,0.2,221.5],[17.75,0.2,221.5],[17.75,105,221.5],[-17.75,105,221.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-13.75,105,177],"b":[-13.75,105,221.5],"n":[0,1,0]},{"a":[-9.75,105,177],"b":[-9.75,105,221.5],"n":[0,1,0]},{"a":[-5.75,105,177],"b":[-5.75,105,221.5],"n":[0,1,0]},{"a":[-1.75,105,177],"b":[-1.75,105,221.5],"n":[0,1,0]},{"a":[2.25,105,177],"b":[2.25,105,221.5],"n":[0,1,0]},{"a":[6.25,105,177],"b":[6.25,105,221.5],"n":[0,1,0]},{"a":[10.25,105,177],"b":[10.25,105,221.5],"n":[0,1,0]},{"a":[14.25,105,177],"b":[14.25,105,221.5],"n":[0,1,0]},{"a":[17.75,4.2,177],"b":[17.75,4.2,221.5],"n":[1,0,0]},{"a":[17.75,8.2,177],"b":[17.75,8.2,221.5],"n":[1,0,0]},{"a":[17.75,12.2,177],"b":[17.75,12.2,221.5],"n":[1,0,0]},{"a":[17.75,16.2,177],"b":[17.75,16.2,221.5],"n":[1,0,0]},{"a":[17.75,20.2,177],"b":[17.75,20.2,221.5],"n":[1,0,0]},{"a":[17.75,24.2,177],"b":[17.75,24.2,221.5],"n":[1,0,0]},{"a":[17.75,28.2,177],"b":[17.75,28.2,221.5],"n":[1,0,0]},{"a":[17.75,32.2,177],"b":[17.75,32.2,221.5],"n":[1,0,0]},{"a":[17.75,36.2,177],"b":[17.75,36.2,221.5],"n":[1,0,0]},{"a":[17.75,40.2,177],"b":[17.75,40.2,221.5],"n":[1,0,0]},{"a":[17.75,44.2,177],"b":[17.75,44.2,221.5],"n":[1,0,0]},{"a":[17.75,48.2,177],"b":[17.75,48.2,221.5],"n":[1,0,0]},{"a":[17.75,52.2,177],"b":[17.75,52.2,221.5],"n":[1,0,0]},{"a":[17.75,56.2,177],"b":[17.75,56.2,221.5],"n":[1,0,0]},{"a":[17.75,60.2,177],"b":[17.75,60.2,221.5],"n":[1,0,0]},{"a":[17.75,64.2,177],"b":[17.75,64.2,221.5],"n":[1,0,0]},{"a":[17.75,68.2,177],"b":[17.75,68.2,221.5],"n":[1,0,0]},{"a":[17.75,72.2,177],"b":[17.75,72.2,221.5],"n":[1,0,0]},{"a":[17.75,76.2,177],"b":[17.75,76.2,221.5],"n":[1,0,0]},{"a":[17.75,80.2,177],"b":[17.75,80.2,221.5],"n":[1,0,0]},{"a":[17.75,84.2,177],"b":[17.75,84.2,221.5],"n":[1,0,0]},{"a":[17.75,88.2,177],"b":[17.75,88.2,221.5],"n":[1,0,0]},{"a":[17.75,92.2,177],"b":[17.75,92.2,221.5],"n":[1,0,0]},{"a":[17.75,96.2,177],"b":[17.75,96.2,221.5],"n":[1,0,0]},{"a":[17.75,100.2,177],"b":[17.75,100.2,221.5],"n":[1,0,0]}],"tone":"hi","step":4,"move":[0,0,55],"wood":true},{"v":[[-17.75,-105,177],[17.75,-105,177],[17.75,-0.2,177],[-17.75,-0.2,177],[-17.75,-105,221.5],[17.75,-105,221.5],[17.75,-0.2,221.5],[-17.75,-0.2,221.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-13.75,-0.2,177],"b":[-13.75,-0.2,221.5],"n":[0,1,0]},{"a":[-9.75,-0.2,177],"b":[-9.75,-0.2,221.5],"n":[0,1,0]},{"a":[-5.75,-0.2,177],"b":[-5.75,-0.2,221.5],"n":[0,1,0]},{"a":[-1.75,-0.2,177],"b":[-1.75,-0.2,221.5],"n":[0,1,0]},{"a":[2.25,-0.2,177],"b":[2.25,-0.2,221.5],"n":[0,1,0]},{"a":[6.25,-0.2,177],"b":[6.25,-0.2,221.5],"n":[0,1,0]},{"a":[10.25,-0.2,177],"b":[10.25,-0.2,221.5],"n":[0,1,0]},{"a":[14.25,-0.2,177],"b":[14.25,-0.2,221.5],"n":[0,1,0]},{"a":[17.75,-101,177],"b":[17.75,-101,221.5],"n":[1,0,0]},{"a":[17.75,-97,177],"b":[17.75,-97,221.5],"n":[1,0,0]},{"a":[17.75,-93,177],"b":[17.75,-93,221.5],"n":[1,0,0]},{"a":[17.75,-89,177],"b":[17.75,-89,221.5],"n":[1,0,0]},{"a":[17.75,-85,177],"b":[17.75,-85,221.5],"n":[1,0,0]},{"a":[17.75,-81,177],"b":[17.75,-81,221.5],"n":[1,0,0]},{"a":[17.75,-77,177],"b":[17.75,-77,221.5],"n":[1,0,0]},{"a":[17.75,-73,177],"b":[17.75,-73,221.5],"n":[1,0,0]},{"a":[17.75,-69,177],"b":[17.75,-69,221.5],"n":[1,0,0]},{"a":[17.75,-65,177],"b":[17.75,-65,221.5],"n":[1,0,0]},{"a":[17.75,-61,177],"b":[17.75,-61,221.5],"n":[1,0,0]},{"a":[17.75,-57,177],"b":[17.75,-57,221.5],"n":[1,0,0]},{"a":[17.75,-53,177],"b":[17.75,-53,221.5],"n":[1,0,0]},{"a":[17.75,-49,177],"b":[17.75,-49,221.5],"n":[1,0,0]},{"a":[17.75,-45,177],"b":[17.75,-45,221.5],"n":[1,0,0]},{"a":[17.75,-41,177],"b":[17.75,-41,221.5],"n":[1,0,0]},{"a":[17.75,-37,177],"b":[17.75,-37,221.5],"n":[1,0,0]},{"a":[17.75,-33,177],"b":[17.75,-33,221.5],"n":[1,0,0]},{"a":[17.75,-29,177],"b":[17.75,-29,221.5],"n":[1,0,0]},{"a":[17.75,-25,177],"b":[17.75,-25,221.5],"n":[1,0,0]},{"a":[17.75,-21,177],"b":[17.75,-21,221.5],"n":[1,0,0]},{"a":[17.75,-17,177],"b":[17.75,-17,221.5],"n":[1,0,0]},{"a":[17.75,-13,177],"b":[17.75,-13,221.5],"n":[1,0,0]},{"a":[17.75,-9,177],"b":[17.75,-9,221.5],"n":[1,0,0]},{"a":[17.75,-5,177],"b":[17.75,-5,221.5],"n":[1,0,0]}],"tone":"hi","step":4,"move":[0,0,55],"wood":true},{"v":[[-25.4,-11,222],[-25.72,-10.22,222],[-26.5,-9.9,222],[-27.28,-10.22,222],[-27.6,-11,222],[-27.28,-11.78,222],[-26.5,-12.1,222],[-25.72,-11.78,222],[-25.4,-11,228],[-25.72,-10.22,228],[-26.5,-9.9,228],[-27.28,-10.22,228],[-27.6,-11,228],[-27.28,-11.78,228],[-26.5,-12.1,228],[-25.72,-11.78,228]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"gone":6},{"v":[[27.6,-11,222],[27.28,-10.22,222],[26.5,-9.9,222],[25.72,-10.22,222],[25.4,-11,222],[25.72,-11.78,222],[26.5,-12.1,222],[27.28,-11.78,222],[27.6,-11,228],[27.28,-10.22,228],[26.5,-9.9,228],[25.72,-10.22,228],[25.4,-11,228],[25.72,-11.78,228],[26.5,-12.1,228],[27.28,-11.78,228]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"gone":6},{"v":[[-25.4,11,222],[-25.72,11.78,222],[-26.5,12.1,222],[-27.28,11.78,222],[-27.6,11,222],[-27.28,10.22,222],[-26.5,9.9,222],[-25.72,10.22,222],[-25.4,11,228],[-25.72,11.78,228],[-26.5,12.1,228],[-27.28,11.78,228],[-27.6,11,228],[-27.28,10.22,228],[-26.5,9.9,228],[-25.72,10.22,228]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"gone":6},{"v":[[27.6,11,222],[27.28,11.78,222],[26.5,12.1,222],[25.72,11.78,222],[25.4,11,222],[25.72,10.22,222],[26.5,9.9,222],[27.28,10.22,222],[27.6,11,228],[27.28,11.78,228],[26.5,12.1,228],[25.72,11.78,228],[25.4,11,228],[25.72,10.22,228],[26.5,9.9,228],[27.28,10.22,228]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":2,"move":[0,0,60],"gone":6},{"v":[[-125,-105,222],[-33,-105,222],[-33,105,222],[-125,105,222],[-125,-105,239.5],[-33,-105,239.5],[-33,105,239.5],[-125,105,239.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-125,105,225.5],"b":[-33,105,225.5],"n":[0,1,0]},{"a":[-33,-105,225.5],"b":[-33,105,225.5],"n":[1,0,0]},{"a":[-125,105,229],"b":[-33,105,229],"n":[0,1,0]},{"a":[-33,-105,229],"b":[-33,105,229],"n":[1,0,0]},{"a":[-125,105,232.5],"b":[-33,105,232.5],"n":[0,1,0]},{"a":[-33,-105,232.5],"b":[-33,105,232.5],"n":[1,0,0]},{"a":[-125,105,236],"b":[-33,105,236],"n":[0,1,0]},{"a":[-33,-105,236],"b":[-33,105,236],"n":[1,0,0]}],"tone":"hi","step":5,"move":[0,0,60],"wood":true},{"v":[[33,-105,222],[125,-105,222],[125,105,222],[33,105,222],[33,-105,239.5],[125,-105,239.5],[125,105,239.5],[33,105,239.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[33,105,225.5],"b":[125,105,225.5],"n":[0,1,0]},{"a":[125,-105,225.5],"b":[125,105,225.5],"n":[1,0,0]},{"a":[33,105,229],"b":[125,105,229],"n":[0,1,0]},{"a":[125,-105,229],"b":[125,105,229],"n":[1,0,0]},{"a":[33,105,232.5],"b":[125,105,232.5],"n":[0,1,0]},{"a":[125,-105,232.5],"b":[125,105,232.5],"n":[1,0,0]},{"a":[33,105,236],"b":[125,105,236],"n":[0,1,0]},{"a":[125,-105,236],"b":[125,105,236],"n":[1,0,0]}],"tone":"hi","step":5,"move":[0,0,60],"wood":true},{"v":[[-33,-105,222],[-15,-105,222],[-15,-21,222],[-33,-21,222],[-33,-105,239.5],[-15,-105,239.5],[-15,-21,239.5],[-33,-21,239.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-33,-21,225.5],"b":[-15,-21,225.5],"n":[0,1,0]},{"a":[-15,-105,225.5],"b":[-15,-21,225.5],"n":[1,0,0]},{"a":[-33,-21,229],"b":[-15,-21,229],"n":[0,1,0]},{"a":[-15,-105,229],"b":[-15,-21,229],"n":[1,0,0]},{"a":[-33,-21,232.5],"b":[-15,-21,232.5],"n":[0,1,0]},{"a":[-15,-105,232.5],"b":[-15,-21,232.5],"n":[1,0,0]},{"a":[-33,-21,236],"b":[-15,-21,236],"n":[0,1,0]},{"a":[-15,-105,236],"b":[-15,-21,236],"n":[1,0,0]}],"tone":"hi","step":5,"move":[0,0,60],"wood":true},{"v":[[-33,21,222],[-15,21,222],[-15,105,222],[-33,105,222],[-33,21,239.5],[-15,21,239.5],[-15,105,239.5],[-33,105,239.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-33,105,225.5],"b":[-15,105,225.5],"n":[0,1,0]},{"a":[-15,21,225.5],"b":[-15,105,225.5],"n":[1,0,0]},{"a":[-33,105,229],"b":[-15,105,229],"n":[0,1,0]},{"a":[-15,21,229],"b":[-15,105,229],"n":[1,0,0]},{"a":[-33,105,232.5],"b":[-15,105,232.5],"n":[0,1,0]},{"a":[-15,21,232.5],"b":[-15,105,232.5],"n":[1,0,0]},{"a":[-33,105,236],"b":[-15,105,236],"n":[0,1,0]},{"a":[-15,21,236],"b":[-15,105,236],"n":[1,0,0]}],"tone":"hi","step":5,"move":[0,0,60],"wood":true},{"v":[[15,-105,222],[33,-105,222],[33,-21,222],[15,-21,222],[15,-105,239.5],[33,-105,239.5],[33,-21,239.5],[15,-21,239.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[15,-21,225.5],"b":[33,-21,225.5],"n":[0,1,0]},{"a":[33,-105,225.5],"b":[33,-21,225.5],"n":[1,0,0]},{"a":[15,-21,229],"b":[33,-21,229],"n":[0,1,0]},{"a":[33,-105,229],"b":[33,-21,229],"n":[1,0,0]},{"a":[15,-21,232.5],"b":[33,-21,232.5],"n":[0,1,0]},{"a":[33,-105,232.5],"b":[33,-21,232.5],"n":[1,0,0]},{"a":[15,-21,236],"b":[33,-21,236],"n":[0,1,0]},{"a":[33,-105,236],"b":[33,-21,236],"n":[1,0,0]}],"tone":"hi","step":5,"move":[0,0,60],"wood":true},{"v":[[15,21,222],[33,21,222],[33,105,222],[15,105,222],[15,21,239.5],[33,21,239.5],[33,105,239.5],[15,105,239.5]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[15,105,225.5],"b":[33,105,225.5],"n":[0,1,0]},{"a":[33,21,225.5],"b":[33,105,225.5],"n":[1,0,0]},{"a":[15,105,229],"b":[33,105,229],"n":[0,1,0]},{"a":[33,21,229],"b":[33,105,229],"n":[1,0,0]},{"a":[15,105,232.5],"b":[33,105,232.5],"n":[0,1,0]},{"a":[33,21,232.5],"b":[33,105,232.5],"n":[1,0,0]},{"a":[15,105,236],"b":[33,105,236],"n":[0,1,0]},{"a":[33,21,236],"b":[33,105,236],"n":[1,0,0]}],"tone":"hi","step":5,"move":[0,0,60],"wood":true},{"v":[[-129,-98.4,239.5],[-99,-98.4,239.5],[-99,-97.6,239.5],[-129,-97.6,239.5],[-129,-98.4,248],[-99,-98.4,248],[-99,-97.6,248],[-129,-97.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-127,-97.6,239.5],"b":[-125,-97.6,248],"n":[0,1,0]},{"a":[-124,-97.6,239.5],"b":[-122,-97.6,248],"n":[0,1,0]},{"a":[-121,-97.6,239.5],"b":[-119,-97.6,248],"n":[0,1,0]},{"a":[-118,-97.6,239.5],"b":[-116,-97.6,248],"n":[0,1,0]},{"a":[-115,-97.6,239.5],"b":[-113,-97.6,248],"n":[0,1,0]},{"a":[-112,-97.6,239.5],"b":[-110,-97.6,248],"n":[0,1,0]},{"a":[-109,-97.6,239.5],"b":[-107,-97.6,248],"n":[0,1,0]},{"a":[-106,-97.6,239.5],"b":[-104,-97.6,248],"n":[0,1,0]},{"a":[-103,-97.6,239.5],"b":[-101,-97.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-87,-98.4,239.5],[-57,-98.4,239.5],[-57,-97.6,239.5],[-87,-97.6,239.5],[-87,-98.4,248],[-57,-98.4,248],[-57,-97.6,248],[-87,-97.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-85,-97.6,239.5],"b":[-83,-97.6,248],"n":[0,1,0]},{"a":[-82,-97.6,239.5],"b":[-80,-97.6,248],"n":[0,1,0]},{"a":[-79,-97.6,239.5],"b":[-77,-97.6,248],"n":[0,1,0]},{"a":[-76,-97.6,239.5],"b":[-74,-97.6,248],"n":[0,1,0]},{"a":[-73,-97.6,239.5],"b":[-71,-97.6,248],"n":[0,1,0]},{"a":[-70,-97.6,239.5],"b":[-68,-97.6,248],"n":[0,1,0]},{"a":[-67,-97.6,239.5],"b":[-65,-97.6,248],"n":[0,1,0]},{"a":[-64,-97.6,239.5],"b":[-62,-97.6,248],"n":[0,1,0]},{"a":[-61,-97.6,239.5],"b":[-59,-97.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[45,-98.4,239.5],[75,-98.4,239.5],[75,-97.6,239.5],[45,-97.6,239.5],[45,-98.4,248],[75,-98.4,248],[75,-97.6,248],[45,-97.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[47,-97.6,239.5],"b":[49,-97.6,248],"n":[0,1,0]},{"a":[50,-97.6,239.5],"b":[52,-97.6,248],"n":[0,1,0]},{"a":[53,-97.6,239.5],"b":[55,-97.6,248],"n":[0,1,0]},{"a":[56,-97.6,239.5],"b":[58,-97.6,248],"n":[0,1,0]},{"a":[59,-97.6,239.5],"b":[61,-97.6,248],"n":[0,1,0]},{"a":[62,-97.6,239.5],"b":[64,-97.6,248],"n":[0,1,0]},{"a":[65,-97.6,239.5],"b":[67,-97.6,248],"n":[0,1,0]},{"a":[68,-97.6,239.5],"b":[70,-97.6,248],"n":[0,1,0]},{"a":[71,-97.6,239.5],"b":[73,-97.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[87,-98.4,239.5],[117,-98.4,239.5],[117,-97.6,239.5],[87,-97.6,239.5],[87,-98.4,248],[117,-98.4,248],[117,-97.6,248],[87,-97.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[89,-97.6,239.5],"b":[91,-97.6,248],"n":[0,1,0]},{"a":[92,-97.6,239.5],"b":[94,-97.6,248],"n":[0,1,0]},{"a":[95,-97.6,239.5],"b":[97,-97.6,248],"n":[0,1,0]},{"a":[98,-97.6,239.5],"b":[100,-97.6,248],"n":[0,1,0]},{"a":[101,-97.6,239.5],"b":[103,-97.6,248],"n":[0,1,0]},{"a":[104,-97.6,239.5],"b":[106,-97.6,248],"n":[0,1,0]},{"a":[107,-97.6,239.5],"b":[109,-97.6,248],"n":[0,1,0]},{"a":[110,-97.6,239.5],"b":[112,-97.6,248],"n":[0,1,0]},{"a":[113,-97.6,239.5],"b":[115,-97.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-117,-70.4,239.5],[-87,-70.4,239.5],[-87,-69.6,239.5],[-117,-69.6,239.5],[-117,-70.4,248],[-87,-70.4,248],[-87,-69.6,248],[-117,-69.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-115,-69.6,239.5],"b":[-113,-69.6,248],"n":[0,1,0]},{"a":[-112,-69.6,239.5],"b":[-110,-69.6,248],"n":[0,1,0]},{"a":[-109,-69.6,239.5],"b":[-107,-69.6,248],"n":[0,1,0]},{"a":[-106,-69.6,239.5],"b":[-104,-69.6,248],"n":[0,1,0]},{"a":[-103,-69.6,239.5],"b":[-101,-69.6,248],"n":[0,1,0]},{"a":[-100,-69.6,239.5],"b":[-98,-69.6,248],"n":[0,1,0]},{"a":[-97,-69.6,239.5],"b":[-95,-69.6,248],"n":[0,1,0]},{"a":[-94,-69.6,239.5],"b":[-92,-69.6,248],"n":[0,1,0]},{"a":[-91,-69.6,239.5],"b":[-89,-69.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-75,-70.4,239.5],[-45,-70.4,239.5],[-45,-69.6,239.5],[-75,-69.6,239.5],[-75,-70.4,248],[-45,-70.4,248],[-45,-69.6,248],[-75,-69.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-73,-69.6,239.5],"b":[-71,-69.6,248],"n":[0,1,0]},{"a":[-70,-69.6,239.5],"b":[-68,-69.6,248],"n":[0,1,0]},{"a":[-67,-69.6,239.5],"b":[-65,-69.6,248],"n":[0,1,0]},{"a":[-64,-69.6,239.5],"b":[-62,-69.6,248],"n":[0,1,0]},{"a":[-61,-69.6,239.5],"b":[-59,-69.6,248],"n":[0,1,0]},{"a":[-58,-69.6,239.5],"b":[-56,-69.6,248],"n":[0,1,0]},{"a":[-55,-69.6,239.5],"b":[-53,-69.6,248],"n":[0,1,0]},{"a":[-52,-69.6,239.5],"b":[-50,-69.6,248],"n":[0,1,0]},{"a":[-49,-69.6,239.5],"b":[-47,-69.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[57,-70.4,239.5],[87,-70.4,239.5],[87,-69.6,239.5],[57,-69.6,239.5],[57,-70.4,248],[87,-70.4,248],[87,-69.6,248],[57,-69.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[59,-69.6,239.5],"b":[61,-69.6,248],"n":[0,1,0]},{"a":[62,-69.6,239.5],"b":[64,-69.6,248],"n":[0,1,0]},{"a":[65,-69.6,239.5],"b":[67,-69.6,248],"n":[0,1,0]},{"a":[68,-69.6,239.5],"b":[70,-69.6,248],"n":[0,1,0]},{"a":[71,-69.6,239.5],"b":[73,-69.6,248],"n":[0,1,0]},{"a":[74,-69.6,239.5],"b":[76,-69.6,248],"n":[0,1,0]},{"a":[77,-69.6,239.5],"b":[79,-69.6,248],"n":[0,1,0]},{"a":[80,-69.6,239.5],"b":[82,-69.6,248],"n":[0,1,0]},{"a":[83,-69.6,239.5],"b":[85,-69.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[99,-70.4,239.5],[129,-70.4,239.5],[129,-69.6,239.5],[99,-69.6,239.5],[99,-70.4,248],[129,-70.4,248],[129,-69.6,248],[99,-69.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[101,-69.6,239.5],"b":[103,-69.6,248],"n":[0,1,0]},{"a":[104,-69.6,239.5],"b":[106,-69.6,248],"n":[0,1,0]},{"a":[107,-69.6,239.5],"b":[109,-69.6,248],"n":[0,1,0]},{"a":[110,-69.6,239.5],"b":[112,-69.6,248],"n":[0,1,0]},{"a":[113,-69.6,239.5],"b":[115,-69.6,248],"n":[0,1,0]},{"a":[116,-69.6,239.5],"b":[118,-69.6,248],"n":[0,1,0]},{"a":[119,-69.6,239.5],"b":[121,-69.6,248],"n":[0,1,0]},{"a":[122,-69.6,239.5],"b":[124,-69.6,248],"n":[0,1,0]},{"a":[125,-69.6,239.5],"b":[127,-69.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-129,-42.4,239.5],[-99,-42.4,239.5],[-99,-41.6,239.5],[-129,-41.6,239.5],[-129,-42.4,248],[-99,-42.4,248],[-99,-41.6,248],[-129,-41.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-127,-41.6,239.5],"b":[-125,-41.6,248],"n":[0,1,0]},{"a":[-124,-41.6,239.5],"b":[-122,-41.6,248],"n":[0,1,0]},{"a":[-121,-41.6,239.5],"b":[-119,-41.6,248],"n":[0,1,0]},{"a":[-118,-41.6,239.5],"b":[-116,-41.6,248],"n":[0,1,0]},{"a":[-115,-41.6,239.5],"b":[-113,-41.6,248],"n":[0,1,0]},{"a":[-112,-41.6,239.5],"b":[-110,-41.6,248],"n":[0,1,0]},{"a":[-109,-41.6,239.5],"b":[-107,-41.6,248],"n":[0,1,0]},{"a":[-106,-41.6,239.5],"b":[-104,-41.6,248],"n":[0,1,0]},{"a":[-103,-41.6,239.5],"b":[-101,-41.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-87,-42.4,239.5],[-57,-42.4,239.5],[-57,-41.6,239.5],[-87,-41.6,239.5],[-87,-42.4,248],[-57,-42.4,248],[-57,-41.6,248],[-87,-41.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-85,-41.6,239.5],"b":[-83,-41.6,248],"n":[0,1,0]},{"a":[-82,-41.6,239.5],"b":[-80,-41.6,248],"n":[0,1,0]},{"a":[-79,-41.6,239.5],"b":[-77,-41.6,248],"n":[0,1,0]},{"a":[-76,-41.6,239.5],"b":[-74,-41.6,248],"n":[0,1,0]},{"a":[-73,-41.6,239.5],"b":[-71,-41.6,248],"n":[0,1,0]},{"a":[-70,-41.6,239.5],"b":[-68,-41.6,248],"n":[0,1,0]},{"a":[-67,-41.6,239.5],"b":[-65,-41.6,248],"n":[0,1,0]},{"a":[-64,-41.6,239.5],"b":[-62,-41.6,248],"n":[0,1,0]},{"a":[-61,-41.6,239.5],"b":[-59,-41.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[45,-42.4,239.5],[75,-42.4,239.5],[75,-41.6,239.5],[45,-41.6,239.5],[45,-42.4,248],[75,-42.4,248],[75,-41.6,248],[45,-41.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[47,-41.6,239.5],"b":[49,-41.6,248],"n":[0,1,0]},{"a":[50,-41.6,239.5],"b":[52,-41.6,248],"n":[0,1,0]},{"a":[53,-41.6,239.5],"b":[55,-41.6,248],"n":[0,1,0]},{"a":[56,-41.6,239.5],"b":[58,-41.6,248],"n":[0,1,0]},{"a":[59,-41.6,239.5],"b":[61,-41.6,248],"n":[0,1,0]},{"a":[62,-41.6,239.5],"b":[64,-41.6,248],"n":[0,1,0]},{"a":[65,-41.6,239.5],"b":[67,-41.6,248],"n":[0,1,0]},{"a":[68,-41.6,239.5],"b":[70,-41.6,248],"n":[0,1,0]},{"a":[71,-41.6,239.5],"b":[73,-41.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[87,-42.4,239.5],[117,-42.4,239.5],[117,-41.6,239.5],[87,-41.6,239.5],[87,-42.4,248],[117,-42.4,248],[117,-41.6,248],[87,-41.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[89,-41.6,239.5],"b":[91,-41.6,248],"n":[0,1,0]},{"a":[92,-41.6,239.5],"b":[94,-41.6,248],"n":[0,1,0]},{"a":[95,-41.6,239.5],"b":[97,-41.6,248],"n":[0,1,0]},{"a":[98,-41.6,239.5],"b":[100,-41.6,248],"n":[0,1,0]},{"a":[101,-41.6,239.5],"b":[103,-41.6,248],"n":[0,1,0]},{"a":[104,-41.6,239.5],"b":[106,-41.6,248],"n":[0,1,0]},{"a":[107,-41.6,239.5],"b":[109,-41.6,248],"n":[0,1,0]},{"a":[110,-41.6,239.5],"b":[112,-41.6,248],"n":[0,1,0]},{"a":[113,-41.6,239.5],"b":[115,-41.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-117,-14.4,239.5],[-87,-14.4,239.5],[-87,-13.6,239.5],[-117,-13.6,239.5],[-117,-14.4,248],[-87,-14.4,248],[-87,-13.6,248],[-117,-13.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-115,-13.6,239.5],"b":[-113,-13.6,248],"n":[0,1,0]},{"a":[-112,-13.6,239.5],"b":[-110,-13.6,248],"n":[0,1,0]},{"a":[-109,-13.6,239.5],"b":[-107,-13.6,248],"n":[0,1,0]},{"a":[-106,-13.6,239.5],"b":[-104,-13.6,248],"n":[0,1,0]},{"a":[-103,-13.6,239.5],"b":[-101,-13.6,248],"n":[0,1,0]},{"a":[-100,-13.6,239.5],"b":[-98,-13.6,248],"n":[0,1,0]},{"a":[-97,-13.6,239.5],"b":[-95,-13.6,248],"n":[0,1,0]},{"a":[-94,-13.6,239.5],"b":[-92,-13.6,248],"n":[0,1,0]},{"a":[-91,-13.6,239.5],"b":[-89,-13.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-75,-14.4,239.5],[-45,-14.4,239.5],[-45,-13.6,239.5],[-75,-13.6,239.5],[-75,-14.4,248],[-45,-14.4,248],[-45,-13.6,248],[-75,-13.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-73,-13.6,239.5],"b":[-71,-13.6,248],"n":[0,1,0]},{"a":[-70,-13.6,239.5],"b":[-68,-13.6,248],"n":[0,1,0]},{"a":[-67,-13.6,239.5],"b":[-65,-13.6,248],"n":[0,1,0]},{"a":[-64,-13.6,239.5],"b":[-62,-13.6,248],"n":[0,1,0]},{"a":[-61,-13.6,239.5],"b":[-59,-13.6,248],"n":[0,1,0]},{"a":[-58,-13.6,239.5],"b":[-56,-13.6,248],"n":[0,1,0]},{"a":[-55,-13.6,239.5],"b":[-53,-13.6,248],"n":[0,1,0]},{"a":[-52,-13.6,239.5],"b":[-50,-13.6,248],"n":[0,1,0]},{"a":[-49,-13.6,239.5],"b":[-47,-13.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[57,-14.4,239.5],[87,-14.4,239.5],[87,-13.6,239.5],[57,-13.6,239.5],[57,-14.4,248],[87,-14.4,248],[87,-13.6,248],[57,-13.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[59,-13.6,239.5],"b":[61,-13.6,248],"n":[0,1,0]},{"a":[62,-13.6,239.5],"b":[64,-13.6,248],"n":[0,1,0]},{"a":[65,-13.6,239.5],"b":[67,-13.6,248],"n":[0,1,0]},{"a":[68,-13.6,239.5],"b":[70,-13.6,248],"n":[0,1,0]},{"a":[71,-13.6,239.5],"b":[73,-13.6,248],"n":[0,1,0]},{"a":[74,-13.6,239.5],"b":[76,-13.6,248],"n":[0,1,0]},{"a":[77,-13.6,239.5],"b":[79,-13.6,248],"n":[0,1,0]},{"a":[80,-13.6,239.5],"b":[82,-13.6,248],"n":[0,1,0]},{"a":[83,-13.6,239.5],"b":[85,-13.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[99,-14.4,239.5],[129,-14.4,239.5],[129,-13.6,239.5],[99,-13.6,239.5],[99,-14.4,248],[129,-14.4,248],[129,-13.6,248],[99,-13.6,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[101,-13.6,239.5],"b":[103,-13.6,248],"n":[0,1,0]},{"a":[104,-13.6,239.5],"b":[106,-13.6,248],"n":[0,1,0]},{"a":[107,-13.6,239.5],"b":[109,-13.6,248],"n":[0,1,0]},{"a":[110,-13.6,239.5],"b":[112,-13.6,248],"n":[0,1,0]},{"a":[113,-13.6,239.5],"b":[115,-13.6,248],"n":[0,1,0]},{"a":[116,-13.6,239.5],"b":[118,-13.6,248],"n":[0,1,0]},{"a":[119,-13.6,239.5],"b":[121,-13.6,248],"n":[0,1,0]},{"a":[122,-13.6,239.5],"b":[124,-13.6,248],"n":[0,1,0]},{"a":[125,-13.6,239.5],"b":[127,-13.6,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-129,13.6,239.5],[-99,13.6,239.5],[-99,14.4,239.5],[-129,14.4,239.5],[-129,13.6,248],[-99,13.6,248],[-99,14.4,248],[-129,14.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-127,14.4,239.5],"b":[-125,14.4,248],"n":[0,1,0]},{"a":[-124,14.4,239.5],"b":[-122,14.4,248],"n":[0,1,0]},{"a":[-121,14.4,239.5],"b":[-119,14.4,248],"n":[0,1,0]},{"a":[-118,14.4,239.5],"b":[-116,14.4,248],"n":[0,1,0]},{"a":[-115,14.4,239.5],"b":[-113,14.4,248],"n":[0,1,0]},{"a":[-112,14.4,239.5],"b":[-110,14.4,248],"n":[0,1,0]},{"a":[-109,14.4,239.5],"b":[-107,14.4,248],"n":[0,1,0]},{"a":[-106,14.4,239.5],"b":[-104,14.4,248],"n":[0,1,0]},{"a":[-103,14.4,239.5],"b":[-101,14.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-87,13.6,239.5],[-57,13.6,239.5],[-57,14.4,239.5],[-87,14.4,239.5],[-87,13.6,248],[-57,13.6,248],[-57,14.4,248],[-87,14.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-85,14.4,239.5],"b":[-83,14.4,248],"n":[0,1,0]},{"a":[-82,14.4,239.5],"b":[-80,14.4,248],"n":[0,1,0]},{"a":[-79,14.4,239.5],"b":[-77,14.4,248],"n":[0,1,0]},{"a":[-76,14.4,239.5],"b":[-74,14.4,248],"n":[0,1,0]},{"a":[-73,14.4,239.5],"b":[-71,14.4,248],"n":[0,1,0]},{"a":[-70,14.4,239.5],"b":[-68,14.4,248],"n":[0,1,0]},{"a":[-67,14.4,239.5],"b":[-65,14.4,248],"n":[0,1,0]},{"a":[-64,14.4,239.5],"b":[-62,14.4,248],"n":[0,1,0]},{"a":[-61,14.4,239.5],"b":[-59,14.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[45,13.6,239.5],[75,13.6,239.5],[75,14.4,239.5],[45,14.4,239.5],[45,13.6,248],[75,13.6,248],[75,14.4,248],[45,14.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[47,14.4,239.5],"b":[49,14.4,248],"n":[0,1,0]},{"a":[50,14.4,239.5],"b":[52,14.4,248],"n":[0,1,0]},{"a":[53,14.4,239.5],"b":[55,14.4,248],"n":[0,1,0]},{"a":[56,14.4,239.5],"b":[58,14.4,248],"n":[0,1,0]},{"a":[59,14.4,239.5],"b":[61,14.4,248],"n":[0,1,0]},{"a":[62,14.4,239.5],"b":[64,14.4,248],"n":[0,1,0]},{"a":[65,14.4,239.5],"b":[67,14.4,248],"n":[0,1,0]},{"a":[68,14.4,239.5],"b":[70,14.4,248],"n":[0,1,0]},{"a":[71,14.4,239.5],"b":[73,14.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[87,13.6,239.5],[117,13.6,239.5],[117,14.4,239.5],[87,14.4,239.5],[87,13.6,248],[117,13.6,248],[117,14.4,248],[87,14.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[89,14.4,239.5],"b":[91,14.4,248],"n":[0,1,0]},{"a":[92,14.4,239.5],"b":[94,14.4,248],"n":[0,1,0]},{"a":[95,14.4,239.5],"b":[97,14.4,248],"n":[0,1,0]},{"a":[98,14.4,239.5],"b":[100,14.4,248],"n":[0,1,0]},{"a":[101,14.4,239.5],"b":[103,14.4,248],"n":[0,1,0]},{"a":[104,14.4,239.5],"b":[106,14.4,248],"n":[0,1,0]},{"a":[107,14.4,239.5],"b":[109,14.4,248],"n":[0,1,0]},{"a":[110,14.4,239.5],"b":[112,14.4,248],"n":[0,1,0]},{"a":[113,14.4,239.5],"b":[115,14.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-117,41.6,239.5],[-87,41.6,239.5],[-87,42.4,239.5],[-117,42.4,239.5],[-117,41.6,248],[-87,41.6,248],[-87,42.4,248],[-117,42.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-115,42.4,239.5],"b":[-113,42.4,248],"n":[0,1,0]},{"a":[-112,42.4,239.5],"b":[-110,42.4,248],"n":[0,1,0]},{"a":[-109,42.4,239.5],"b":[-107,42.4,248],"n":[0,1,0]},{"a":[-106,42.4,239.5],"b":[-104,42.4,248],"n":[0,1,0]},{"a":[-103,42.4,239.5],"b":[-101,42.4,248],"n":[0,1,0]},{"a":[-100,42.4,239.5],"b":[-98,42.4,248],"n":[0,1,0]},{"a":[-97,42.4,239.5],"b":[-95,42.4,248],"n":[0,1,0]},{"a":[-94,42.4,239.5],"b":[-92,42.4,248],"n":[0,1,0]},{"a":[-91,42.4,239.5],"b":[-89,42.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-75,41.6,239.5],[-45,41.6,239.5],[-45,42.4,239.5],[-75,42.4,239.5],[-75,41.6,248],[-45,41.6,248],[-45,42.4,248],[-75,42.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-73,42.4,239.5],"b":[-71,42.4,248],"n":[0,1,0]},{"a":[-70,42.4,239.5],"b":[-68,42.4,248],"n":[0,1,0]},{"a":[-67,42.4,239.5],"b":[-65,42.4,248],"n":[0,1,0]},{"a":[-64,42.4,239.5],"b":[-62,42.4,248],"n":[0,1,0]},{"a":[-61,42.4,239.5],"b":[-59,42.4,248],"n":[0,1,0]},{"a":[-58,42.4,239.5],"b":[-56,42.4,248],"n":[0,1,0]},{"a":[-55,42.4,239.5],"b":[-53,42.4,248],"n":[0,1,0]},{"a":[-52,42.4,239.5],"b":[-50,42.4,248],"n":[0,1,0]},{"a":[-49,42.4,239.5],"b":[-47,42.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[57,41.6,239.5],[87,41.6,239.5],[87,42.4,239.5],[57,42.4,239.5],[57,41.6,248],[87,41.6,248],[87,42.4,248],[57,42.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[59,42.4,239.5],"b":[61,42.4,248],"n":[0,1,0]},{"a":[62,42.4,239.5],"b":[64,42.4,248],"n":[0,1,0]},{"a":[65,42.4,239.5],"b":[67,42.4,248],"n":[0,1,0]},{"a":[68,42.4,239.5],"b":[70,42.4,248],"n":[0,1,0]},{"a":[71,42.4,239.5],"b":[73,42.4,248],"n":[0,1,0]},{"a":[74,42.4,239.5],"b":[76,42.4,248],"n":[0,1,0]},{"a":[77,42.4,239.5],"b":[79,42.4,248],"n":[0,1,0]},{"a":[80,42.4,239.5],"b":[82,42.4,248],"n":[0,1,0]},{"a":[83,42.4,239.5],"b":[85,42.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60]},{"v":[[99,41.6,239.5],[129,41.6,239.5],[129,42.4,239.5],[99,42.4,239.5],[99,41.6,248],[129,41.6,248],[129,42.4,248],[99,42.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[101,42.4,239.5],"b":[103,42.4,248],"n":[0,1,0]},{"a":[104,42.4,239.5],"b":[106,42.4,248],"n":[0,1,0]},{"a":[107,42.4,239.5],"b":[109,42.4,248],"n":[0,1,0]},{"a":[110,42.4,239.5],"b":[112,42.4,248],"n":[0,1,0]},{"a":[113,42.4,239.5],"b":[115,42.4,248],"n":[0,1,0]},{"a":[116,42.4,239.5],"b":[118,42.4,248],"n":[0,1,0]},{"a":[119,42.4,239.5],"b":[121,42.4,248],"n":[0,1,0]},{"a":[122,42.4,239.5],"b":[124,42.4,248],"n":[0,1,0]},{"a":[125,42.4,239.5],"b":[127,42.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60]},{"v":[[-129,69.6,239.5],[-99,69.6,239.5],[-99,70.4,239.5],[-129,70.4,239.5],[-129,69.6,248],[-99,69.6,248],[-99,70.4,248],[-129,70.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-127,70.4,239.5],"b":[-125,70.4,248],"n":[0,1,0]},{"a":[-124,70.4,239.5],"b":[-122,70.4,248],"n":[0,1,0]},{"a":[-121,70.4,239.5],"b":[-119,70.4,248],"n":[0,1,0]},{"a":[-118,70.4,239.5],"b":[-116,70.4,248],"n":[0,1,0]},{"a":[-115,70.4,239.5],"b":[-113,70.4,248],"n":[0,1,0]},{"a":[-112,70.4,239.5],"b":[-110,70.4,248],"n":[0,1,0]},{"a":[-109,70.4,239.5],"b":[-107,70.4,248],"n":[0,1,0]},{"a":[-106,70.4,239.5],"b":[-104,70.4,248],"n":[0,1,0]},{"a":[-103,70.4,239.5],"b":[-101,70.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-87,69.6,239.5],[-57,69.6,239.5],[-57,70.4,239.5],[-87,70.4,239.5],[-87,69.6,248],[-57,69.6,248],[-57,70.4,248],[-87,70.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-85,70.4,239.5],"b":[-83,70.4,248],"n":[0,1,0]},{"a":[-82,70.4,239.5],"b":[-80,70.4,248],"n":[0,1,0]},{"a":[-79,70.4,239.5],"b":[-77,70.4,248],"n":[0,1,0]},{"a":[-76,70.4,239.5],"b":[-74,70.4,248],"n":[0,1,0]},{"a":[-73,70.4,239.5],"b":[-71,70.4,248],"n":[0,1,0]},{"a":[-70,70.4,239.5],"b":[-68,70.4,248],"n":[0,1,0]},{"a":[-67,70.4,239.5],"b":[-65,70.4,248],"n":[0,1,0]},{"a":[-64,70.4,239.5],"b":[-62,70.4,248],"n":[0,1,0]},{"a":[-61,70.4,239.5],"b":[-59,70.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[45,69.6,239.5],[75,69.6,239.5],[75,70.4,239.5],[45,70.4,239.5],[45,69.6,248],[75,69.6,248],[75,70.4,248],[45,70.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[47,70.4,239.5],"b":[49,70.4,248],"n":[0,1,0]},{"a":[50,70.4,239.5],"b":[52,70.4,248],"n":[0,1,0]},{"a":[53,70.4,239.5],"b":[55,70.4,248],"n":[0,1,0]},{"a":[56,70.4,239.5],"b":[58,70.4,248],"n":[0,1,0]},{"a":[59,70.4,239.5],"b":[61,70.4,248],"n":[0,1,0]},{"a":[62,70.4,239.5],"b":[64,70.4,248],"n":[0,1,0]},{"a":[65,70.4,239.5],"b":[67,70.4,248],"n":[0,1,0]},{"a":[68,70.4,239.5],"b":[70,70.4,248],"n":[0,1,0]},{"a":[71,70.4,239.5],"b":[73,70.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60]},{"v":[[87,69.6,239.5],[117,69.6,239.5],[117,70.4,239.5],[87,70.4,239.5],[87,69.6,248],[117,69.6,248],[117,70.4,248],[87,70.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[89,70.4,239.5],"b":[91,70.4,248],"n":[0,1,0]},{"a":[92,70.4,239.5],"b":[94,70.4,248],"n":[0,1,0]},{"a":[95,70.4,239.5],"b":[97,70.4,248],"n":[0,1,0]},{"a":[98,70.4,239.5],"b":[100,70.4,248],"n":[0,1,0]},{"a":[101,70.4,239.5],"b":[103,70.4,248],"n":[0,1,0]},{"a":[104,70.4,239.5],"b":[106,70.4,248],"n":[0,1,0]},{"a":[107,70.4,239.5],"b":[109,70.4,248],"n":[0,1,0]},{"a":[110,70.4,239.5],"b":[112,70.4,248],"n":[0,1,0]},{"a":[113,70.4,239.5],"b":[115,70.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60]},{"v":[[-117,97.6,239.5],[-87,97.6,239.5],[-87,98.4,239.5],[-117,98.4,239.5],[-117,97.6,248],[-87,97.6,248],[-87,98.4,248],[-117,98.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-115,98.4,239.5],"b":[-113,98.4,248],"n":[0,1,0]},{"a":[-112,98.4,239.5],"b":[-110,98.4,248],"n":[0,1,0]},{"a":[-109,98.4,239.5],"b":[-107,98.4,248],"n":[0,1,0]},{"a":[-106,98.4,239.5],"b":[-104,98.4,248],"n":[0,1,0]},{"a":[-103,98.4,239.5],"b":[-101,98.4,248],"n":[0,1,0]},{"a":[-100,98.4,239.5],"b":[-98,98.4,248],"n":[0,1,0]},{"a":[-97,98.4,239.5],"b":[-95,98.4,248],"n":[0,1,0]},{"a":[-94,98.4,239.5],"b":[-92,98.4,248],"n":[0,1,0]},{"a":[-91,98.4,239.5],"b":[-89,98.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[-75,97.6,239.5],[-45,97.6,239.5],[-45,98.4,239.5],[-75,98.4,239.5],[-75,97.6,248],[-45,97.6,248],[-45,98.4,248],[-75,98.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-73,98.4,239.5],"b":[-71,98.4,248],"n":[0,1,0]},{"a":[-70,98.4,239.5],"b":[-68,98.4,248],"n":[0,1,0]},{"a":[-67,98.4,239.5],"b":[-65,98.4,248],"n":[0,1,0]},{"a":[-64,98.4,239.5],"b":[-62,98.4,248],"n":[0,1,0]},{"a":[-61,98.4,239.5],"b":[-59,98.4,248],"n":[0,1,0]},{"a":[-58,98.4,239.5],"b":[-56,98.4,248],"n":[0,1,0]},{"a":[-55,98.4,239.5],"b":[-53,98.4,248],"n":[0,1,0]},{"a":[-52,98.4,239.5],"b":[-50,98.4,248],"n":[0,1,0]},{"a":[-49,98.4,239.5],"b":[-47,98.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60],"gone":9},{"v":[[57,97.6,239.5],[87,97.6,239.5],[87,98.4,239.5],[57,98.4,239.5],[57,97.6,248],[87,97.6,248],[87,98.4,248],[57,98.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[59,98.4,239.5],"b":[61,98.4,248],"n":[0,1,0]},{"a":[62,98.4,239.5],"b":[64,98.4,248],"n":[0,1,0]},{"a":[65,98.4,239.5],"b":[67,98.4,248],"n":[0,1,0]},{"a":[68,98.4,239.5],"b":[70,98.4,248],"n":[0,1,0]},{"a":[71,98.4,239.5],"b":[73,98.4,248],"n":[0,1,0]},{"a":[74,98.4,239.5],"b":[76,98.4,248],"n":[0,1,0]},{"a":[77,98.4,239.5],"b":[79,98.4,248],"n":[0,1,0]},{"a":[80,98.4,239.5],"b":[82,98.4,248],"n":[0,1,0]},{"a":[83,98.4,239.5],"b":[85,98.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60]},{"v":[[99,97.6,239.5],[129,97.6,239.5],[129,98.4,239.5],[99,98.4,239.5],[99,97.6,248],[129,97.6,248],[129,98.4,248],[99,98.4,248]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[101,98.4,239.5],"b":[103,98.4,248],"n":[0,1,0]},{"a":[104,98.4,239.5],"b":[106,98.4,248],"n":[0,1,0]},{"a":[107,98.4,239.5],"b":[109,98.4,248],"n":[0,1,0]},{"a":[110,98.4,239.5],"b":[112,98.4,248],"n":[0,1,0]},{"a":[113,98.4,239.5],"b":[115,98.4,248],"n":[0,1,0]},{"a":[116,98.4,239.5],"b":[118,98.4,248],"n":[0,1,0]},{"a":[119,98.4,239.5],"b":[121,98.4,248],"n":[0,1,0]},{"a":[122,98.4,239.5],"b":[124,98.4,248],"n":[0,1,0]},{"a":[125,98.4,239.5],"b":[127,98.4,248],"n":[0,1,0]}],"tone":"lo","step":5,"move":[0,0,60]},{"v":[[-31,-15,222],[31,-15,222],[31,15,222],[-31,15,222],[-31,-15,225],[31,-15,225],[31,15,225],[-31,15,225]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":6,"move":[0,0,65],"dots":[[-26.5,-11,225],[26.5,-11,225],[-26.5,11,225],[26.5,11,225]]},{"v":[[-31,-15,249],[31,-15,249],[31,15,249],[-31,15,249],[-31,-15,252],[31,-15,252],[31,15,252],[-31,15,252]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":6,"move":[0,0,65],"dots":[[-26.5,-11,252],[26.5,-11,252],[-26.5,11,252],[26.5,11,252]]},{"v":[[-8,-8,225],[8,-8,225],[8,8,225],[-8,8,225],[-8,-8,249],[8,-8,249],[8,8,249],[-8,8,249]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":6,"move":[0,0,65]},{"v":[[-23.8,-11,225],[-25.15,-8.66,225],[-27.85,-8.66,225],[-29.2,-11,225],[-27.85,-13.34,225],[-25.15,-13.34,225],[-23.8,-11,227.4],[-25.15,-8.66,227.4],[-27.85,-8.66,227.4],[-29.2,-11,227.4],[-27.85,-13.34,227.4],[-25.15,-13.34,227.4]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":6,"move":[0,0,65]},{"v":[[29.2,-11,225],[27.85,-8.66,225],[25.15,-8.66,225],[23.8,-11,225],[25.15,-13.34,225],[27.85,-13.34,225],[29.2,-11,227.4],[27.85,-8.66,227.4],[25.15,-8.66,227.4],[23.8,-11,227.4],[25.15,-13.34,227.4],[27.85,-13.34,227.4]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":6,"move":[0,0,65]},{"v":[[-23.8,11,225],[-25.15,13.34,225],[-27.85,13.34,225],[-29.2,11,225],[-27.85,8.66,225],[-25.15,8.66,225],[-23.8,11,227.4],[-25.15,13.34,227.4],[-27.85,13.34,227.4],[-29.2,11,227.4],[-27.85,8.66,227.4],[-25.15,8.66,227.4]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":6,"move":[0,0,65]},{"v":[[29.2,11,225],[27.85,13.34,225],[25.15,13.34,225],[23.8,11,225],[25.15,8.66,225],[27.85,8.66,225],[29.2,11,227.4],[27.85,13.34,227.4],[25.15,13.34,227.4],[23.8,11,227.4],[25.15,8.66,227.4],[27.85,8.66,227.4]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":6,"move":[0,0,65]},{"v":[[-35,-18,252],[35,-18,252],[35,18,252],[-35,18,252],[-35,-18,307],[35,-18,307],[35,18,307],[-35,18,307]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[{"a":[-31,18,252],"b":[-31,18,307],"n":[0,1,0]},{"a":[-27,18,252],"b":[-27,18,307],"n":[0,1,0]},{"a":[-23,18,252],"b":[-23,18,307],"n":[0,1,0]},{"a":[-19,18,252],"b":[-19,18,307],"n":[0,1,0]},{"a":[-15,18,252],"b":[-15,18,307],"n":[0,1,0]},{"a":[-11,18,252],"b":[-11,18,307],"n":[0,1,0]},{"a":[-7,18,252],"b":[-7,18,307],"n":[0,1,0]},{"a":[-3,18,252],"b":[-3,18,307],"n":[0,1,0]},{"a":[1,18,252],"b":[1,18,307],"n":[0,1,0]},{"a":[5,18,252],"b":[5,18,307],"n":[0,1,0]},{"a":[9,18,252],"b":[9,18,307],"n":[0,1,0]},{"a":[13,18,252],"b":[13,18,307],"n":[0,1,0]},{"a":[17,18,252],"b":[17,18,307],"n":[0,1,0]},{"a":[21,18,252],"b":[21,18,307],"n":[0,1,0]},{"a":[25,18,252],"b":[25,18,307],"n":[0,1,0]},{"a":[29,18,252],"b":[29,18,307],"n":[0,1,0]},{"a":[33,18,252],"b":[33,18,307],"n":[0,1,0]},{"a":[35,-14,252],"b":[35,-14,307],"n":[1,0,0]},{"a":[35,-10,252],"b":[35,-10,307],"n":[1,0,0]},{"a":[35,-6,252],"b":[35,-6,307],"n":[1,0,0]},{"a":[35,-2,252],"b":[35,-2,307],"n":[1,0,0]},{"a":[35,2,252],"b":[35,2,307],"n":[1,0,0]},{"a":[35,6,252],"b":[35,6,307],"n":[1,0,0]},{"a":[35,10,252],"b":[35,10,307],"n":[1,0,0]},{"a":[35,14,252],"b":[35,14,307],"n":[1,0,0]}],"tone":"hi","step":7,"move":[0,0,60],"wood":true},{"v":[[-25.4,-11,248],[-25.72,-10.22,248],[-26.5,-9.9,248],[-27.28,-10.22,248],[-27.6,-11,248],[-27.28,-11.78,248],[-26.5,-12.1,248],[-25.72,-11.78,248],[-25.4,-11,252],[-25.72,-10.22,252],[-26.5,-9.9,252],[-27.28,-10.22,252],[-27.6,-11,252],[-27.28,-11.78,252],[-26.5,-12.1,252],[-25.72,-11.78,252]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":7,"move":[0,0,60],"gone":7},{"v":[[-23.8,-11,246.6],[-25.15,-8.66,246.6],[-27.85,-8.66,246.6],[-29.2,-11,246.6],[-27.85,-13.34,246.6],[-25.15,-13.34,246.6],[-23.8,-11,249],[-25.15,-8.66,249],[-27.85,-8.66,249],[-29.2,-11,249],[-27.85,-13.34,249],[-25.15,-13.34,249]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":7,"move":[0,0,60]},{"v":[[27.6,-11,248],[27.28,-10.22,248],[26.5,-9.9,248],[25.72,-10.22,248],[25.4,-11,248],[25.72,-11.78,248],[26.5,-12.1,248],[27.28,-11.78,248],[27.6,-11,252],[27.28,-10.22,252],[26.5,-9.9,252],[25.72,-10.22,252],[25.4,-11,252],[25.72,-11.78,252],[26.5,-12.1,252],[27.28,-11.78,252]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":7,"move":[0,0,60],"gone":7},{"v":[[29.2,-11,246.6],[27.85,-8.66,246.6],[25.15,-8.66,246.6],[23.8,-11,246.6],[25.15,-13.34,246.6],[27.85,-13.34,246.6],[29.2,-11,249],[27.85,-8.66,249],[25.15,-8.66,249],[23.8,-11,249],[25.15,-13.34,249],[27.85,-13.34,249]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":7,"move":[0,0,60]},{"v":[[-25.4,11,248],[-25.72,11.78,248],[-26.5,12.1,248],[-27.28,11.78,248],[-27.6,11,248],[-27.28,10.22,248],[-26.5,9.9,248],[-25.72,10.22,248],[-25.4,11,252],[-25.72,11.78,252],[-26.5,12.1,252],[-27.28,11.78,252],[-27.6,11,252],[-27.28,10.22,252],[-26.5,9.9,252],[-25.72,10.22,252]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":7,"move":[0,0,60],"gone":7},{"v":[[-23.8,11,246.6],[-25.15,13.34,246.6],[-27.85,13.34,246.6],[-29.2,11,246.6],[-27.85,8.66,246.6],[-25.15,8.66,246.6],[-23.8,11,249],[-25.15,13.34,249],[-27.85,13.34,249],[-29.2,11,249],[-27.85,8.66,249],[-25.15,8.66,249]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":7,"move":[0,0,60]},{"v":[[27.6,11,248],[27.28,11.78,248],[26.5,12.1,248],[25.72,11.78,248],[25.4,11,248],[25.72,10.22,248],[26.5,9.9,248],[27.28,10.22,248],[27.6,11,252],[27.28,11.78,252],[26.5,12.1,252],[25.72,11.78,252],[25.4,11,252],[25.72,10.22,252],[26.5,9.9,252],[27.28,10.22,252]],"f":[[0,1,2,3,4,5,6,7],[8,9,10,11,12,13,14,15],[0,1,9,8],[1,2,10,9],[2,3,11,10],[3,4,12,11],[4,5,13,12],[5,6,14,13],[6,7,15,14],[7,0,8,15]],"lines":[],"tone":"mid","step":7,"move":[0,0,60],"gone":7},{"v":[[29.2,11,246.6],[27.85,13.34,246.6],[25.15,13.34,246.6],[23.8,11,246.6],[25.15,8.66,246.6],[27.85,8.66,246.6],[29.2,11,249],[27.85,13.34,249],[25.15,13.34,249],[23.8,11,249],[25.15,8.66,249],[27.85,8.66,249]],"f":[[0,1,2,3,4,5],[6,7,8,9,10,11],[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[5,0,6,11]],"lines":[],"tone":"mid","step":7,"move":[0,0,60]},{"v":[[-125,-105,239.5],[-45,-105,239.5],[-45,-98.4,239.5],[-125,-98.4,239.5],[-125,-105,242],[-45,-105,242],[-45,-98.4,242],[-125,-98.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,-97.6,239.5],[-45,-97.6,239.5],[-45,-70.4,239.5],[-125,-70.4,239.5],[-125,-97.6,242],[-45,-97.6,242],[-45,-70.4,242],[-125,-70.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,-69.6,239.5],[-45,-69.6,239.5],[-45,-42.4,239.5],[-125,-42.4,239.5],[-125,-69.6,242],[-45,-69.6,242],[-45,-42.4,242],[-125,-42.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,-41.6,239.5],[-45,-41.6,239.5],[-45,-14.4,239.5],[-125,-14.4,239.5],[-125,-41.6,242],[-45,-41.6,242],[-45,-14.4,242],[-125,-14.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,-13.6,239.5],[-45,-13.6,239.5],[-45,13.6,239.5],[-125,13.6,239.5],[-125,-13.6,242],[-45,-13.6,242],[-45,13.6,242],[-125,13.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,14.4,239.5],[-45,14.4,239.5],[-45,21,239.5],[-125,21,239.5],[-125,14.4,242],[-45,14.4,242],[-45,21,242],[-125,21,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,21,239.5],[-45,21,239.5],[-45,41.6,239.5],[-125,41.6,239.5],[-125,21,242],[-45,21,242],[-45,41.6,242],[-125,41.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,42.4,239.5],[-45,42.4,239.5],[-45,69.6,239.5],[-125,69.6,239.5],[-125,42.4,242],[-45,42.4,242],[-45,69.6,242],[-125,69.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,70.4,239.5],[-45,70.4,239.5],[-45,97.6,239.5],[-125,97.6,239.5],[-125,70.4,242],[-45,70.4,242],[-45,97.6,242],[-125,97.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-125,98.4,239.5],[-45,98.4,239.5],[-45,105,239.5],[-125,105,239.5],[-125,98.4,242],[-45,98.4,242],[-45,105,242],[-125,105,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,-105,239.5],[125,-105,239.5],[125,-98.4,239.5],[45,-98.4,239.5],[45,-105,242],[125,-105,242],[125,-98.4,242],[45,-98.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,-97.6,239.5],[125,-97.6,239.5],[125,-70.4,239.5],[45,-70.4,239.5],[45,-97.6,242],[125,-97.6,242],[125,-70.4,242],[45,-70.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,-69.6,239.5],[125,-69.6,239.5],[125,-42.4,239.5],[45,-42.4,239.5],[45,-69.6,242],[125,-69.6,242],[125,-42.4,242],[45,-42.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,-41.6,239.5],[125,-41.6,239.5],[125,-14.4,239.5],[45,-14.4,239.5],[45,-41.6,242],[125,-41.6,242],[125,-14.4,242],[45,-14.4,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,-13.6,239.5],[125,-13.6,239.5],[125,13.6,239.5],[45,13.6,239.5],[45,-13.6,242],[125,-13.6,242],[125,13.6,242],[45,13.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,14.4,239.5],[125,14.4,239.5],[125,21,239.5],[45,21,239.5],[45,14.4,242],[125,14.4,242],[125,21,242],[45,21,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[45,21,239.5],[125,21,239.5],[125,41.6,239.5],[45,41.6,239.5],[45,21,242],[125,21,242],[125,41.6,242],[45,41.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true},{"v":[[45,42.4,239.5],[125,42.4,239.5],[125,69.6,239.5],[45,69.6,239.5],[45,42.4,242],[125,42.4,242],[125,69.6,242],[45,69.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true},{"v":[[45,70.4,239.5],[125,70.4,239.5],[125,97.6,239.5],[45,97.6,239.5],[45,70.4,242],[125,70.4,242],[125,97.6,242],[45,97.6,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true},{"v":[[45,98.4,239.5],[125,98.4,239.5],[125,105,239.5],[45,105,239.5],[45,98.4,242],[125,98.4,242],[125,105,242],[45,105,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true},{"v":[[-45,-105,239.5],[-15,-105,239.5],[-15,-21,239.5],[-45,-21,239.5],[-45,-105,242],[-15,-105,242],[-15,-21,242],[-45,-21,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[-45,21,239.5],[-15,21,239.5],[-15,105,239.5],[-45,105,239.5],[-45,21,242],[-15,21,242],[-15,105,242],[-45,105,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[15,-105,239.5],[45,-105,239.5],[45,-21,239.5],[15,-21,239.5],[15,-105,242],[45,-105,242],[45,-21,242],[15,-21,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true,"gone":9},{"v":[[15,21,239.5],[45,21,239.5],[45,105,239.5],[15,105,239.5],[15,21,242],[45,21,242],[45,105,242],[15,105,242]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"lo","step":8,"move":[0,0,55],"ins":true},{"v":[[-14.3,-105,225.7],[-12.7,-105,225.7],[-12.7,21,225.7],[-14.3,21,225.7],[-14.3,-105,227.3],[-12.7,-105,227.3],[-12.7,21,227.3],[-14.3,21,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.3,21,225.7],[-12.7,21,225.7],[-12.7,105,225.7],[-14.3,105,225.7],[-14.3,21,227.3],[-12.7,21,227.3],[-12.7,105,227.3],[-14.3,105,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[-14.3,-105,237.7],[-12.7,-105,237.7],[-12.7,21,237.7],[-14.3,21,237.7],[-14.3,-105,239.3],[-12.7,-105,239.3],[-12.7,21,239.3],[-14.3,21,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.3,21,237.7],[-12.7,21,237.7],[-12.7,105,237.7],[-14.3,105,237.7],[-14.3,21,239.3],[-12.7,21,239.3],[-12.7,105,239.3],[-14.3,105,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[-11.3,-105,225.7],[-9.7,-105,225.7],[-9.7,21,225.7],[-11.3,21,225.7],[-11.3,-105,227.3],[-9.7,-105,227.3],[-9.7,21,227.3],[-11.3,21,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[-11.3,21,225.7],[-9.7,21,225.7],[-9.7,105,225.7],[-11.3,105,225.7],[-11.3,21,227.3],[-9.7,21,227.3],[-9.7,105,227.3],[-11.3,105,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[-11.3,-105,237.7],[-9.7,-105,237.7],[-9.7,21,237.7],[-11.3,21,237.7],[-11.3,-105,239.3],[-9.7,-105,239.3],[-9.7,21,239.3],[-11.3,21,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[-11.3,21,237.7],[-9.7,21,237.7],[-9.7,105,237.7],[-11.3,105,237.7],[-11.3,21,239.3],[-9.7,21,239.3],[-9.7,105,239.3],[-11.3,105,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[9.7,-105,225.7],[11.3,-105,225.7],[11.3,21,225.7],[9.7,21,225.7],[9.7,-105,227.3],[11.3,-105,227.3],[11.3,21,227.3],[9.7,21,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[9.7,21,225.7],[11.3,21,225.7],[11.3,105,225.7],[9.7,105,225.7],[9.7,21,227.3],[11.3,21,227.3],[11.3,105,227.3],[9.7,105,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[9.7,-105,237.7],[11.3,-105,237.7],[11.3,21,237.7],[9.7,21,237.7],[9.7,-105,239.3],[11.3,-105,239.3],[11.3,21,239.3],[9.7,21,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[9.7,21,237.7],[11.3,21,237.7],[11.3,105,237.7],[9.7,105,237.7],[9.7,21,239.3],[11.3,21,239.3],[11.3,105,239.3],[9.7,105,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[12.7,-105,225.7],[14.3,-105,225.7],[14.3,21,225.7],[12.7,21,225.7],[12.7,-105,227.3],[14.3,-105,227.3],[14.3,21,227.3],[12.7,21,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[12.7,21,225.7],[14.3,21,225.7],[14.3,105,225.7],[12.7,105,225.7],[12.7,21,227.3],[14.3,21,227.3],[14.3,105,227.3],[12.7,105,227.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[12.7,-105,237.7],[14.3,-105,237.7],[14.3,21,237.7],[12.7,21,237.7],[12.7,-105,239.3],[14.3,-105,239.3],[14.3,21,239.3],[12.7,21,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55],"gone":9},{"v":[[12.7,21,237.7],[14.3,21,237.7],[14.3,105,237.7],[12.7,105,237.7],[12.7,21,239.3],[14.3,21,239.3],[14.3,105,239.3],[12.7,105,239.3]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"hi","step":8,"move":[0,0,55]},{"v":[[-14.4,-100.4,224.8],[14.4,-100.4,224.8],[14.4,-99.6,224.8],[-14.4,-99.6,224.8],[-14.4,-100.4,225.6],[14.4,-100.4,225.6],[14.4,-99.6,225.6],[-14.4,-99.6,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-100.4,239.4],[14.4,-100.4,239.4],[14.4,-99.6,239.4],[-14.4,-99.6,239.4],[-14.4,-100.4,240.2],[14.4,-100.4,240.2],[14.4,-99.6,240.2],[-14.4,-99.6,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15.2,-100.4,225],[-15,-100.4,225],[-15,-99.6,225],[-15.2,-99.6,225],[-15.2,-100.4,240],[-15,-100.4,240],[-15,-99.6,240],[-15.2,-99.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-100.4,225],[-14.4,-100.4,225],[-14.4,-99.6,225],[-15,-99.6,225],[-15,-100.4,240],[-14.4,-100.4,240],[-14.4,-99.6,240],[-15,-99.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[14.4,-100.4,225],[15.2,-100.4,225],[15.2,-99.6,225],[14.4,-99.6,225],[14.4,-100.4,240],[15.2,-100.4,240],[15.2,-99.6,240],[14.4,-99.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-80.4,224.8],[14.4,-80.4,224.8],[14.4,-79.6,224.8],[-14.4,-79.6,224.8],[-14.4,-80.4,225.6],[14.4,-80.4,225.6],[14.4,-79.6,225.6],[-14.4,-79.6,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-80.4,239.4],[14.4,-80.4,239.4],[14.4,-79.6,239.4],[-14.4,-79.6,239.4],[-14.4,-80.4,240.2],[14.4,-80.4,240.2],[14.4,-79.6,240.2],[-14.4,-79.6,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15.2,-80.4,225],[-15,-80.4,225],[-15,-79.6,225],[-15.2,-79.6,225],[-15.2,-80.4,240],[-15,-80.4,240],[-15,-79.6,240],[-15.2,-79.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-80.4,225],[-14.4,-80.4,225],[-14.4,-79.6,225],[-15,-79.6,225],[-15,-80.4,240],[-14.4,-80.4,240],[-14.4,-79.6,240],[-15,-79.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[14.4,-80.4,225],[15.2,-80.4,225],[15.2,-79.6,225],[14.4,-79.6,225],[14.4,-80.4,240],[15.2,-80.4,240],[15.2,-79.6,240],[14.4,-79.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-60.4,224.8],[14.4,-60.4,224.8],[14.4,-59.6,224.8],[-14.4,-59.6,224.8],[-14.4,-60.4,225.6],[14.4,-60.4,225.6],[14.4,-59.6,225.6],[-14.4,-59.6,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-60.4,239.4],[14.4,-60.4,239.4],[14.4,-59.6,239.4],[-14.4,-59.6,239.4],[-14.4,-60.4,240.2],[14.4,-60.4,240.2],[14.4,-59.6,240.2],[-14.4,-59.6,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15.2,-60.4,225],[-15,-60.4,225],[-15,-59.6,225],[-15.2,-59.6,225],[-15.2,-60.4,240],[-15,-60.4,240],[-15,-59.6,240],[-15.2,-59.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-60.4,225],[-14.4,-60.4,225],[-14.4,-59.6,225],[-15,-59.6,225],[-15,-60.4,240],[-14.4,-60.4,240],[-14.4,-59.6,240],[-15,-59.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[14.4,-60.4,225],[15.2,-60.4,225],[15.2,-59.6,225],[14.4,-59.6,225],[14.4,-60.4,240],[15.2,-60.4,240],[15.2,-59.6,240],[14.4,-59.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-40.4,224.8],[14.4,-40.4,224.8],[14.4,-39.6,224.8],[-14.4,-39.6,224.8],[-14.4,-40.4,225.6],[14.4,-40.4,225.6],[14.4,-39.6,225.6],[-14.4,-39.6,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-40.4,239.4],[14.4,-40.4,239.4],[14.4,-39.6,239.4],[-14.4,-39.6,239.4],[-14.4,-40.4,240.2],[14.4,-40.4,240.2],[14.4,-39.6,240.2],[-14.4,-39.6,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15.2,-40.4,225],[-15,-40.4,225],[-15,-39.6,225],[-15.2,-39.6,225],[-15.2,-40.4,240],[-15,-40.4,240],[-15,-39.6,240],[-15.2,-39.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-40.4,225],[-14.4,-40.4,225],[-14.4,-39.6,225],[-15,-39.6,225],[-15,-40.4,240],[-14.4,-40.4,240],[-14.4,-39.6,240],[-15,-39.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[14.4,-40.4,225],[15.2,-40.4,225],[15.2,-39.6,225],[14.4,-39.6,225],[14.4,-40.4,240],[15.2,-40.4,240],[15.2,-39.6,240],[14.4,-39.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-20.4,224.8],[14.4,-20.4,224.8],[14.4,-19.6,224.8],[-14.4,-19.6,224.8],[-14.4,-20.4,225.6],[14.4,-20.4,225.6],[14.4,-19.6,225.6],[-14.4,-19.6,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,-20.4,239.4],[14.4,-20.4,239.4],[14.4,-19.6,239.4],[-14.4,-19.6,239.4],[-14.4,-20.4,240.2],[14.4,-20.4,240.2],[14.4,-19.6,240.2],[-14.4,-19.6,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15.2,-20.4,225],[-15,-20.4,225],[-15,-19.6,225],[-15.2,-19.6,225],[-15.2,-20.4,240],[-15,-20.4,240],[-15,-19.6,240],[-15.2,-19.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-20.4,225],[-14.4,-20.4,225],[-14.4,-19.6,225],[-15,-19.6,225],[-15,-20.4,240],[-14.4,-20.4,240],[-14.4,-19.6,240],[-15,-19.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[14.4,-20.4,225],[15.2,-20.4,225],[15.2,-19.6,225],[14.4,-19.6,225],[14.4,-20.4,240],[15.2,-20.4,240],[15.2,-19.6,240],[14.4,-19.6,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,19.6,224.8],[14.4,19.6,224.8],[14.4,20.4,224.8],[-14.4,20.4,224.8],[-14.4,19.6,225.6],[14.4,19.6,225.6],[14.4,20.4,225.6],[-14.4,20.4,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,19.6,239.4],[14.4,19.6,239.4],[14.4,20.4,239.4],[-14.4,20.4,239.4],[-14.4,19.6,240.2],[14.4,19.6,240.2],[14.4,20.4,240.2],[-14.4,20.4,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15.2,19.6,225],[-15,19.6,225],[-15,20.4,225],[-15.2,20.4,225],[-15.2,19.6,240],[-15,19.6,240],[-15,20.4,240],[-15.2,20.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,19.6,225],[-14.4,19.6,225],[-14.4,20.4,225],[-15,20.4,225],[-15,19.6,240],[-14.4,19.6,240],[-14.4,20.4,240],[-15,20.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[14.4,19.6,225],[15.2,19.6,225],[15.2,20.4,225],[14.4,20.4,225],[14.4,19.6,240],[15.2,19.6,240],[15.2,20.4,240],[14.4,20.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-14.4,39.6,224.8],[14.4,39.6,224.8],[14.4,40.4,224.8],[-14.4,40.4,224.8],[-14.4,39.6,225.6],[14.4,39.6,225.6],[14.4,40.4,225.6],[-14.4,40.4,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,39.6,239.4],[14.4,39.6,239.4],[14.4,40.4,239.4],[-14.4,40.4,239.4],[-14.4,39.6,240.2],[14.4,39.6,240.2],[14.4,40.4,240.2],[-14.4,40.4,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-15.2,39.6,225],[-15,39.6,225],[-15,40.4,225],[-15.2,40.4,225],[-15.2,39.6,240],[-15,39.6,240],[-15,40.4,240],[-15.2,40.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,39.6,225],[-14.4,39.6,225],[-14.4,40.4,225],[-15,40.4,225],[-15,39.6,240],[-14.4,39.6,240],[-14.4,40.4,240],[-15,40.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[14.4,39.6,225],[15.2,39.6,225],[15.2,40.4,225],[14.4,40.4,225],[14.4,39.6,240],[15.2,39.6,240],[15.2,40.4,240],[14.4,40.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,59.6,224.8],[14.4,59.6,224.8],[14.4,60.4,224.8],[-14.4,60.4,224.8],[-14.4,59.6,225.6],[14.4,59.6,225.6],[14.4,60.4,225.6],[-14.4,60.4,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,59.6,239.4],[14.4,59.6,239.4],[14.4,60.4,239.4],[-14.4,60.4,239.4],[-14.4,59.6,240.2],[14.4,59.6,240.2],[14.4,60.4,240.2],[-14.4,60.4,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-15.2,59.6,225],[-15,59.6,225],[-15,60.4,225],[-15.2,60.4,225],[-15.2,59.6,240],[-15,59.6,240],[-15,60.4,240],[-15.2,60.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,59.6,225],[-14.4,59.6,225],[-14.4,60.4,225],[-15,60.4,225],[-15,59.6,240],[-14.4,59.6,240],[-14.4,60.4,240],[-15,60.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[14.4,59.6,225],[15.2,59.6,225],[15.2,60.4,225],[14.4,60.4,225],[14.4,59.6,240],[15.2,59.6,240],[15.2,60.4,240],[14.4,60.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,79.6,224.8],[14.4,79.6,224.8],[14.4,80.4,224.8],[-14.4,80.4,224.8],[-14.4,79.6,225.6],[14.4,79.6,225.6],[14.4,80.4,225.6],[-14.4,80.4,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,79.6,239.4],[14.4,79.6,239.4],[14.4,80.4,239.4],[-14.4,80.4,239.4],[-14.4,79.6,240.2],[14.4,79.6,240.2],[14.4,80.4,240.2],[-14.4,80.4,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-15.2,79.6,225],[-15,79.6,225],[-15,80.4,225],[-15.2,80.4,225],[-15.2,79.6,240],[-15,79.6,240],[-15,80.4,240],[-15.2,80.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,79.6,225],[-14.4,79.6,225],[-14.4,80.4,225],[-15,80.4,225],[-15,79.6,240],[-14.4,79.6,240],[-14.4,80.4,240],[-15,80.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[14.4,79.6,225],[15.2,79.6,225],[15.2,80.4,225],[14.4,80.4,225],[14.4,79.6,240],[15.2,79.6,240],[15.2,80.4,240],[14.4,80.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,99.6,224.8],[14.4,99.6,224.8],[14.4,100.4,224.8],[-14.4,100.4,224.8],[-14.4,99.6,225.6],[14.4,99.6,225.6],[14.4,100.4,225.6],[-14.4,100.4,225.6]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-14.4,99.6,239.4],[14.4,99.6,239.4],[14.4,100.4,239.4],[-14.4,100.4,239.4],[-14.4,99.6,240.2],[14.4,99.6,240.2],[14.4,100.4,240.2],[-14.4,100.4,240.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-15.2,99.6,225],[-15,99.6,225],[-15,100.4,225],[-15.2,100.4,225],[-15.2,99.6,240],[-15,99.6,240],[-15,100.4,240],[-15.2,100.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,99.6,225],[-14.4,99.6,225],[-14.4,100.4,225],[-15,100.4,225],[-15,99.6,240],[-14.4,99.6,240],[-14.4,100.4,240],[-15,100.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[14.4,99.6,225],[15.2,99.6,225],[15.2,100.4,225],[14.4,100.4,225],[14.4,99.6,240],[15.2,99.6,240],[15.2,100.4,240],[14.4,100.4,240]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-120.45,-105,248.3],[-119.55,-105,248.3],[-119.55,21,248.3],[-120.45,21,248.3],[-120.45,-105,249.1],[-119.55,-105,249.1],[-119.55,21,249.1],[-120.45,21,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-120.45,21,248.3],[-119.55,21,248.3],[-119.55,105,248.3],[-120.45,105,248.3],[-120.45,21,249.1],[-119.55,21,249.1],[-119.55,105,249.1],[-120.45,105,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-90.45,-105,248.3],[-89.55,-105,248.3],[-89.55,21,248.3],[-90.45,21,248.3],[-90.45,-105,249.1],[-89.55,-105,249.1],[-89.55,21,249.1],[-90.45,21,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-90.45,21,248.3],[-89.55,21,248.3],[-89.55,105,248.3],[-90.45,105,248.3],[-90.45,21,249.1],[-89.55,21,249.1],[-89.55,105,249.1],[-90.45,105,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-60.45,-105,248.3],[-59.55,-105,248.3],[-59.55,21,248.3],[-60.45,21,248.3],[-60.45,-105,249.1],[-59.55,-105,249.1],[-59.55,21,249.1],[-60.45,21,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-60.45,21,248.3],[-59.55,21,248.3],[-59.55,105,248.3],[-60.45,105,248.3],[-60.45,21,249.1],[-59.55,21,249.1],[-59.55,105,249.1],[-60.45,105,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[59.55,-105,248.3],[60.45,-105,248.3],[60.45,21,248.3],[59.55,21,248.3],[59.55,-105,249.1],[60.45,-105,249.1],[60.45,21,249.1],[59.55,21,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[59.55,21,248.3],[60.45,21,248.3],[60.45,105,248.3],[59.55,105,248.3],[59.55,21,249.1],[60.45,21,249.1],[60.45,105,249.1],[59.55,105,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[89.55,-105,248.3],[90.45,-105,248.3],[90.45,21,248.3],[89.55,21,248.3],[89.55,-105,249.1],[90.45,-105,249.1],[90.45,21,249.1],[89.55,21,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[89.55,21,248.3],[90.45,21,248.3],[90.45,105,248.3],[89.55,105,248.3],[89.55,21,249.1],[90.45,21,249.1],[90.45,105,249.1],[89.55,105,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[119.55,-105,248.3],[120.45,-105,248.3],[120.45,21,248.3],[119.55,21,248.3],[119.55,-105,249.1],[120.45,-105,249.1],[120.45,21,249.1],[119.55,21,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[119.55,21,248.3],[120.45,21,248.3],[120.45,105,248.3],[119.55,105,248.3],[119.55,21,249.1],[120.45,21,249.1],[120.45,105,249.1],[119.55,105,249.1]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-125,-90.45,249.15],[-15,-90.45,249.15],[-15,-89.55,249.15],[-125,-89.55,249.15],[-125,-90.45,249.95],[-15,-90.45,249.95],[-15,-89.55,249.95],[-125,-89.55,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-90.45,249.15],[125,-90.45,249.15],[125,-89.55,249.15],[-15,-89.55,249.15],[-15,-90.45,249.95],[125,-90.45,249.95],[125,-89.55,249.95],[-15,-89.55,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-125,-60.45,249.15],[-15,-60.45,249.15],[-15,-59.55,249.15],[-125,-59.55,249.15],[-125,-60.45,249.95],[-15,-60.45,249.95],[-15,-59.55,249.95],[-125,-59.55,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-60.45,249.15],[125,-60.45,249.15],[125,-59.55,249.15],[-15,-59.55,249.15],[-15,-60.45,249.95],[125,-60.45,249.95],[125,-59.55,249.95],[-15,-59.55,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-125,-30.45,249.15],[-15,-30.45,249.15],[-15,-29.55,249.15],[-125,-29.55,249.15],[-125,-30.45,249.95],[-15,-30.45,249.95],[-15,-29.55,249.95],[-125,-29.55,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,-30.45,249.15],[125,-30.45,249.15],[125,-29.55,249.15],[-15,-29.55,249.15],[-15,-30.45,249.95],[125,-30.45,249.95],[125,-29.55,249.95],[-15,-29.55,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-125,-0.45,249.15],[-36,-0.45,249.15],[-36,0.45,249.15],[-125,0.45,249.15],[-125,-0.45,249.95],[-36,-0.45,249.95],[-36,0.45,249.95],[-125,0.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[36,-0.45,249.15],[125,-0.45,249.15],[125,0.45,249.15],[36,0.45,249.15],[36,-0.45,249.95],[125,-0.45,249.95],[125,0.45,249.95],[36,0.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-125,29.55,249.15],[-15,29.55,249.15],[-15,30.45,249.15],[-125,30.45,249.15],[-125,29.55,249.95],[-15,29.55,249.95],[-15,30.45,249.95],[-125,30.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,29.55,249.15],[125,29.55,249.15],[125,30.45,249.15],[-15,30.45,249.15],[-15,29.55,249.95],[125,29.55,249.95],[125,30.45,249.95],[-15,30.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-125,59.55,249.15],[-15,59.55,249.15],[-15,60.45,249.15],[-125,60.45,249.15],[-125,59.55,249.95],[-15,59.55,249.95],[-15,60.45,249.95],[-125,60.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,59.55,249.15],[125,59.55,249.15],[125,60.45,249.15],[-15,60.45,249.15],[-15,59.55,249.95],[125,59.55,249.95],[125,60.45,249.95],[-15,60.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-125,89.55,249.15],[-15,89.55,249.15],[-15,90.45,249.15],[-125,90.45,249.15],[-125,89.55,249.95],[-15,89.55,249.95],[-15,90.45,249.95],[-125,90.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55],"gone":9},{"v":[[-15,89.55,249.15],[125,89.55,249.15],[125,90.45,249.15],[-15,90.45,249.15],[-15,89.55,249.95],[125,89.55,249.95],[125,90.45,249.95],[-15,90.45,249.95]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":8,"move":[0,0,55]},{"v":[[-125,-105,242.2],[-31,-105,242.2],[-31,105,242.2],[-125,105,242.2],[-125,-105,252],[-31,-105,252],[-31,105,252],[-125,105,252]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":9,"move":[0,0,70],"conc":true},{"v":[[31,-105,242.2],[125,-105,242.2],[125,21,242.2],[31,21,242.2],[31,-105,252],[125,-105,252],[125,21,252],[31,21,252]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":9,"move":[0,0,70],"conc":true},{"v":[[-31,-105,242.2],[31,-105,242.2],[31,-15,242.2],[-31,-15,242.2],[-31,-105,252],[31,-105,252],[31,-15,252],[-31,-15,252]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":9,"move":[0,0,70],"conc":true},{"v":[[-31,15,242.2],[-15,15,242.2],[-15,105,242.2],[-31,105,242.2],[-31,15,252],[-15,15,252],[-15,105,252],[-31,105,252]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":9,"move":[0,0,70],"conc":true},{"v":[[-15,15,242.2],[31,15,242.2],[31,21,242.2],[-15,21,242.2],[-15,15,252],[31,15,252],[31,21,252],[-15,21,252]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":9,"move":[0,0,70],"conc":true},{"v":[[-15,-105,222],[15,-105,222],[15,-21,222],[-15,-21,222],[-15,-105,242.2],[15,-105,242.2],[15,-21,242.2],[-15,-21,242.2]],"f":[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],"lines":[],"tone":"mid","step":9,"move":[0,0,70],"conc":true}], STEPS=[["Set the steel base","Stub, base plate, knife plate and gusset arrive welded as one piece and are fixed to the foundation."],["Stand the glulam column","The slotted foot drops over the knife plate and is pinned. The head already has the beam seat and glued-in rods."],["Fit the brace","Two steel plates are pinned into the brace end, then a single large pin joins it to the gusset as a hinge."],["Seat the beams","Two beam ends drop into the slot at the column head, each taking half the column depth."],["Lay the CLT panels","Panel ends bear on the beam edges, leaving a trough along the beam. Mesh shear connectors are already glued in."],["Place the steel pintle","A short steel tube with thick plates top and bottom drops over the rods and is bolted down."],["Stand the upper column","Load from above passes straight through steel to the column below, bypassing the floor."],["Insulation and rebar","Continuous bars run along the beam trough; insulation and mesh cover the panels."],["Pour the concrete","Poured from above, it locks onto the connectors. One corner is left open to show the inside."]];
const svg=document.querySelector(".iso-stage svg"), root=svg.querySelector('[data-part="all"]'), readout=document.querySelector("[data-readout]");
const cam=cameraOf(P);
const V=[cam.cosA*cam.cosE, cam.sinA*cam.cosE, cam.sinE], LIGHT=[-cam.sinA, cam.cosA, 0];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mean=l=>l.reduce((s,p)=>[s[0]+p[0]/l.length,s[1]+p[1]/l.length,s[2]+p[2]/l.length],[0,0,0]);
const d=pts=>pathOf(pts.map(p=>iso(p,P)),true), ln=(a,b)=>pathOf([iso(a,P),iso(b,P)]);
const NS="http://www.w3.org/2000/svg";

// 每个零件的静态画法（相对自身原位），移动时整体平移
for(const p of PARTS){
  const c=mean(p.v);
  p.normals=p.f.map(f=>{const q=f.map(i=>p.v[i]); let n=cross(sub(q[1],q[0]),sub(q[2],q[0])); const l=Math.hypot(...n)||1; n=n.map(x=>x/l); if(dot(n,sub(q[0],c))<0) n=n.map(x=>-x); return n;});
  const vis=p.normals.map(n=>dot(n,V)>1e-6);
  const edges=new Map();
  p.f.forEach((f,fi)=>f.forEach((a,j)=>{const b=f[(j+1)%f.length], key=a<b?a+","+b:b+","+a; (edges.get(key)||edges.set(key,[]).get(key)).push(fi);}));
  let out="", crease="", shades=["","","",""], top="", hidden="";
  for(const [key,[f,g]] of edges){
    const [a,b]=key.split(",").map(Number), seg=ln(p.v[a],p.v[b]);
    if(vis[f]!==vis[g]) out+=seg; else if(vis[f] && dot(p.normals[f],p.normals[g])<.8) crease+=seg;
    hidden+=seg;
  }
  p.f.forEach((f,fi)=>{ if(!vis[fi]) return; const n=p.normals[fi], path=d(f.map(i=>p.v[i]));
    if(n[2]>.9) top+=path; else shades[Math.max(0,Math.min(3,Math.floor((dot(n,LIGHT)+1)*2)))]+=path; });
  let lines=p.lines.filter(l=>dot(l.n,V)>0).map(l=>ln(l.a,l.b)).join("");
  const el=document.createElementNS(NS,"g"); el.setAttribute("class","iso-solid "+(p.conc?"conc":p.wood?"wood":p.floor?"":p.ins?"ins":"steel"));
  const path=(cls,dd,tone)=>dd?'<path class="'+cls+'" d="'+dd+'"'+(tone?' data-tone="'+tone+'"':'')+'/>':"";
  el.innerHTML=shades.map((s,i)=>s?'<path class="iso-shade" data-shade="'+i+'" d="'+s+'"/>':"").join("")+path("iso-top",top)
    +path("iso-line",lines,"faint")+path("iso-line iso-crease",crease,"lo")+path("iso-line iso-edge",out,p.tone)
    +path("hole",(p.holes||[]).map(d).join(""))+path("peg",(p.pegs||[]).map(d).join(""))
    +(p.dots?dotsSvg(p.dots.map(q=>iso(q,P)),{size:1.1,tone:"hi"}):"");
  p.el=el; p.edge=el.querySelector(".iso-edge");
}

function order(list){
  for(const p of list){
    p.w=p.v.map(v=>[v[0]+p.off[0],v[1]+p.off[1],v[2]+p.off[2]]);
    const s=p.w.map(v=>iso(v,P)); p.bb=[Math.min(...s.map(a=>a[0])),Math.max(...s.map(a=>a[0])),Math.min(...s.map(a=>a[1])),Math.max(...s.map(a=>a[1]))];
    p.depth=dot(mean(p.w),V); p.after=[]; p.n=0;
  }
  const front=(a,b)=>{ // 1: a 在 b 前；-1: b 在 a 前；0: 判不出
    for(const [src] of [[a],[b]]) for(const n of src.normals){
      const nv=dot(n,V); if(Math.abs(nv)<1e-4) continue;
      let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
      for(const v of a.w){const t=dot(n,v); a0=Math.min(a0,t); a1=Math.max(a1,t);}
      for(const v of b.w){const t=dot(n,v); b0=Math.min(b0,t); b1=Math.max(b1,t);}
      if(a1<=b0+.02) return nv>0?-1:1;
      if(b1<=a0+.02) return nv>0?1:-1;
    }
    return 0;
  };
  for(let i=0;i<list.length;i++) for(let j=i+1;j<list.length;j++){
    const a=list[i], b=list[j];
    if(a.bb[1]<=b.bb[0]+.3||b.bb[1]<=a.bb[0]+.3||a.bb[3]<=b.bb[2]+.3||b.bb[3]<=a.bb[2]+.3) continue;
    const r=front(a,b)||(a.depth>b.depth?1:-1);
    const [back,fr]=r>0?[b,a]:[a,b]; back.after.push(fr); fr.n++;
  }
  const out=[], left=new Set(list), ready=list.filter(p=>!p.n).sort((a,b)=>b.depth-a.depth);
  while(left.size){
    let p=ready.pop();
    if(!p) p=[...left].sort((a,b)=>a.depth-b.depth)[0];
    if(!left.delete(p)) continue;
    out.push(p); for(const q of p.after) if(!--q.n && left.has(q)) ready.push(q);
  }
  return out;
}

function crop(){ // 裁掉四周空白，让轴测图放大
  const bs=[root.getBBox(), svg.querySelector('[data-part="flow"]').getBBox()];
  const x0=Math.min(...bs.map(b=>b.x))-8, y0=Math.min(...bs.map(b=>b.y))-12;
  const x1=Math.max(...bs.map(b=>b.x+b.width))+8, y1=Math.max(...bs.map(b=>b.y+b.height))+12;
  svg.setAttribute("viewBox",[x0,y0,x1-x0,y1-y0].join(" "));
}
let saved=.55, step=0, pos=0, raf=0, playing=false, see=false, running=false;
function frame(){
  const t=Math.max(0,Math.min(1,(pos-step)/.55)), e=1-Math.pow(1-t,3);
  const list=[];
  for(const p of PARTS){
    const moving=p.step===step+1 && t<1, k=moving?1-e:0;
    const shown=p.step<=step+1 && !(p.gone && step+1>=p.gone && (t>=1||step+1>p.gone)) && (!p.inner || see || moving || step+1<p.stay);
    if(!shown){ p.el.remove(); continue; }
    p.off=p.move.map(m=>m*k);
    p.el.setAttribute("transform",translateAlong(P,p.off));
    p.el.toggleAttribute("data-lit",p.step===step+1 && !p.conc);
    p.edge.setAttribute("data-tone",p.step===step+1 && !p.conc?"lit":p.tone);
    const ghost=see&&(p.wood||p.conc);
    p.el.style.fillOpacity=ghost?.12:""; p.ghost=ghost;
    list.push(p);
  }
  const sorted=order(list);
  for(const p of [...sorted.filter(p=>!p.ghost),...sorted.filter(p=>p.ghost)]) root.appendChild(p.el);
  if(structure) crop();
  running=false;
}
const redraw=()=>{ if(!running){ running=true; requestAnimationFrame(frame); } };
const $=id=>document.getElementById(id);
const dots=STEPS.map((_,i)=>{const b=document.createElement("button"); b.textContent=(i+1)+"  "+STEPS[i][0]; b.onclick=()=>{stop();go(i)}; $("dots").append(b); return b;});
const N=STEPS.length;
function setPos(v){
  pos=Math.max(0,Math.min(N,v)); const s=Math.min(N-1,Math.floor(pos));
  if(s!==step||!$("text").textContent){ step=s; readout.textContent=STEPS[s][0]; $("text").textContent=STEPS[s][1]; $("chap").textContent="Step "+(s+1)+" of "+N; }
  $("scrub").value=pos; redraw();
}
function stop(){cancelAnimationFrame(raf); playing=false; $("play").textContent="Play";}
function run(to,then){ let last=performance.now(); cancelAnimationFrame(raf);
  const tick=now=>{ const v=Math.min(to,pos+Math.min(400,now-last)/2200); last=now; setPos(v); if(v<to) raf=requestAnimationFrame(tick); else if(then) then(); };
  raf=requestAnimationFrame(tick); }
function go(i){ stop(); const s=Math.max(0,Math.min(N-1,i)); setPos(s); run(s+.55); }
$("play").onclick=()=>{ if(playing) return stop(); if(pos>=N-.45) setPos(0); playing=true; $("play").textContent="Pause"; run(N,stop); };
$("scrub").oninput=e=>{ stop(); setPos(+e.target.value); };
for(let i=0;i<N;i++){const k=document.createElement("i"); k.style.left=(i/N*100)+"%"; $("ticks").append(k);}
addEventListener("keydown",e=>{ if(structure) return; if(e.key===" "){e.preventDefault(); $("play").click();}
  if(e.key==="ArrowRight"||e.key==="ArrowDown"){e.preventDefault(); go(step+1);} if(e.key==="ArrowLeft"||e.key==="ArrowUp"){e.preventDefault(); go(step-1);} });
$("see").onclick=()=>{see=!see; $("see").setAttribute("aria-pressed",see); redraw();};
let structure=false;
const fullBox=svg.getAttribute("viewBox");
function mode(on){
  structure=on; stop(); see=on;
  document.body.dataset.theme=document.documentElement.dataset.theme=on?"dark":"light";
  $("theme").textContent=on?"Construction view":"Structure view";
  svg.querySelector('[data-part="flow"]').style.display=on?"":"none";
  root.style.opacity=on?.5:"";
  $("moments").hidden=!on;
  if(!on) svg.setAttribute("viewBox",fullBox);
  $("see").setAttribute("aria-pressed",on);
  for(const id of ["track","see","chap","hint"]) $(id).style.display=on?"none":"";
  $("kind").textContent=on?"Load path":"Connections";
  $("legend").hidden=on; $("lines").hidden=!on;
  if(on){ saved=pos; step=STEPS.length-1; pos=STEPS.length; readout.textContent="How the load travels";
    $("text").textContent="Solid arrows: weight. Dashed arrows: sideways load, direction only. The brace takes tension or compression as the wind or ground motion reverses.";
    dots.forEach(b=>b.setAttribute("aria-pressed",false)); redraw(); }
  else { $("text").textContent=""; setPos(saved); }
}
addEventListener("message",e=>{ if(e.data&&"dark" in e.data&&e.data.dark!==structure) mode(e.data.dark); });
const tell=()=>parent.postMessage({height:document.querySelector("#frame").scrollHeight},"*"); new ResizeObserver(tell).observe(document.querySelector("#frame"));
go(0);
if(location.hash==="#dark") mode(true);
