// The animated field belongs to one mounted viewer.
export function createMotion(stage, field, hour) {
    const ctx = field.getContext('2d');
    const { sin, cos, PI, sqrt, abs, min, max, round, pow } = Math,
        TAU = PI * 2;
    const clamp = (x) => min(1, max(0, x)),
        ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
        lerp = (a, b, p) => a + (b - a) * p;
    let W,
        H,
        S,
        portrait,
        dpr,
        cols,
        rows,
        tileList,
        scene = 0,
        prior = 0,
        entered = -50,
        burst = -50,
        handX = 0,
        handY = 0;
    const steel = Array.from(
        { length: 256 },
        (_, i) => 'rgb(' + round(i * 0.97) + ',' + i + ',' + min(255, round(i * 1.035 + 3)) + ')',
    );
    let seed = 8592;
    function rnd() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    function fit() {
        W = stage.clientWidth;
        H = stage.clientHeight;
        portrait = W / H <= 1.125;
        S = portrait ? min(W, H * 0.56) : min(H, W * 0.72);
        dpr = min(2, devicePixelRatio || 1, 2200 / max(W, H));
        field.width = round(W * dpr);
        field.height = round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cols = portrait ? 118 : 164;
        rows = portrait ? 31 : 44;
        seed = 890;
        tileList = [];
        for (let j = 0; j < rows; j++)
            for (let i = 0; i < cols; i++)
                tileList.push({
                    u: i / cols,
                    v: j / rows,
                    id: j * cols + i,
                    q: rnd(),
                    r: rnd(),
                    a: rnd(),
                    x: 0,
                    y: 0,
                    z: 0,
                    s: 0,
                    o: 0,
                    b: 0,
                    ang: 0,
                    f: 0,
                });
    }
    const tmp = {},
        old = {};
    function shape(k, d, t, a) {
        if (k === 5) {
            k = 0;
            t = 1.25 + 0.66 * sin(t * 0.64);
        } else if (k === 4) k = 3;
        else if (k === 3) k = 4;
        let { u, v, r, q } = d;
        if (portrait && k !== 0 && k !== 2 && k !== 5) {
            u = (d.id % 56) / 56;
            v = Math.floor(d.id / 56) / 66;
        }
        const wave = TAU * u,
            phase = t * 0.65,
            band = v - 0.5,
            theta = TAU * v;
        let x,
            y,
            z,
            ang,
            f,
            s,
            b,
            o = 1,
            roll = 0;
        const scale = S * (portrait ? 1.018 : 0.922);
        const ambient = q > 0.963;
        if (k === 0) {
            const cycle = 0.5 - 0.5 * cos((t - 0.45) * 0.53),
                p = ease((cycle - 0.46) * 2.05);
            const U = wave + 0.19 * sin(t * 0.32) + 0.16 * t,
                V = theta + U * 1.5 - 0.53 * t;
            const radius = 0.318 + 0.133 * cos(V) + 0.048 * sin(3 * U + 0.45 * t);
            const px = radius * cos(U),
                py = radius * sin(U),
                pz = 0.126 * sin(V) + 0.2 * sin(2 * U + 0.45 * t);
            const tilt = 0.77 + 0.18 * cos(phase * 0.58),
                turn = -0.62 + 0.18 * sin(phase * 0.67);
            const ry = py * cos(tilt) - pz * sin(tilt),
                rz = py * sin(tilt) + pz * cos(tilt);
            const X = px * cos(turn) - ry * sin(turn),
                Y = px * sin(turn) + ry * cos(turn);
            const persp = 1 / (1 - 0.62 * rz);
            const dy =
                0.24 * sin(wave * 1.19 + 1.2 * t + band * 2.9) + 0.26 * band + 0.04 * cos(2 * wave - t * 0.82);
            const whorl = 0.5 + 0.5 * sin(2 * U - 3 * V + 0.77 * t);
            roll = 0.2 * sin(U * 3 - t) + 0.19 * cos(V * 2 + t * 0.8) + p * 2.6;
            x = lerp(W * (portrait ? 0.5 : 0.745) + scale * X * persp, W * (1.3 * u - 0.12), p);
            y = lerp(
                H * (portrait ? 0.28 : 0.483) + scale * Y * persp,
                H * (portrait ? 0.285 : 0.46) + dy * S,
                p,
            );
            z = lerp(rz, band * 0.4 + 0.25 * dy, p);
            ang = lerp(U - 0.72 + 0.4 * sin(V), 0.47 * sin(wave + band + t), p) + roll;
            f = lerp(
                0.18 + 0.82 * abs(sin(V) * cos(tilt) + cos(V) * sin(tilt) * sin(U)),
                0.53 + 0.41 * cos(3 * wave + theta * 0.8 + t),
                p,
            );
            s = ((scale * 2.23) / cols) * persp * (0.71 + 0.2 * whorl + 0.14 * r);
            const light = 0.5 + 0.5 * cos(V + 0.85 * sin(3 * U - t * 0.3) + 0.38 * t + 1.0),
                gloss = 0.5 + 0.5 * cos(2 * V + 2.2 * cos(U + 0.2 * t) + 0.53 * t);
            b = lerp(
                28 + 93 * light * light + 132 * pow(gloss, 8) + 55 * pow(whorl, 16),
                35 + 195 * pow(0.5 + 0.5 * cos(theta + wave * 1.5 + t), 4),
                p,
            );
            b *= 0.84 + 0.65 * rz + 0.25 * q;
            if (ambient || r > 0.957) {
                const sw = 1.4 + 0.73 * sin(wave * 2 + phase) + q * 1.1;
                x = lerp(x, (u * 1.29 - 0.14) * W, 0.68);
                y = lerp(y, H * (portrait ? 0.28 : 0.46) + S * band * sw, 0.7);
                s *= 0.22 + 0.65 * d.a;
                o = 0.25 + 0.62 * r;
                ang += t * q;
            }
            if (!portrait) o *= 0.075 + 0.925 * ease((x / W - 0.395) * 6.5);
            else o *= 1 - 0.94 * ease((y / H - 0.366) * 6.3);
        } else {
            const edge = k >= 2,
                curve = wave * 1.13 + phase + band * 1.9;
            const wind = 0.155 * sin(curve) + 0.057 * cos(wave * 1.68 - 0.84 * t + band * 3);
            x = (u * 1.28 - 0.14) * W + S * (0.16 * sin(theta * 0.74 + wave + t * 0.46) + 0.048 * cos(curve));
            y = H * (0.5 + band * 0.98) + S * wind;
            z = 0.23 * sin(wave * 0.94 + theta * 0.65 + phase) + 0.17 * band;
            ang = 0.44 * cos(curve) + 0.35 * sin(theta + phase) + 0.25 * t;
            s = (portrait ? S * 0.023 : ((W * 1.3) / cols + H / rows) * 0.44) * (0.55 + 0.32 * q + 0.68 * z);
            f = 0.16 + 0.84 * abs(cos(phase * 1.6 + curve + band * 5.2));
            const high = 0.5 + 0.5 * cos(9.4 * band + wave * 1.6 + phase * 1.1 + sin(3 * wave - t) * 0.5);
            b = 30 + 160 * pow(high, 6) + 60 * pow(0.5 + 0.5 * cos(curve * 3 + phase), 14);
            if (k === 1) {
                const side = band < 0 ? -1 : 1;
                const spread = abs(band);
                y = H * (0.5 + side * (0.174 + 0.75 * spread)) + S * wind * 0.73;
                y += side * S * 0.04 * sin(3 * wave + phase + theta);
                o = (0.44 + 0.56 * high) * (0.045 + 0.955 * ease((abs(y - 0.5 * H) / H - 0.145) * 8));
                if (!portrait) o += 0.43 * ease((abs(x / W - 0.5) - 0.31) * 6);
            } else if (k === 2) {
                const hour = wave - PI / 2,
                    ring =
                        S *
                        (0.302 +
                            v * 0.167 +
                            0.019 * sin(5 * wave + t * 1.25 + v * 4) +
                            0.039 * v * v * cos(3 * wave + theta + t));
                x = W * (portrait ? 0.5 : 0.735) + ring * cos(hour);
                y = H * (portrait ? 0.294 : 0.483) + ring * sin(hour);
                z = band * 0.21;
                ang = hour + 0.5 * sin(wave + v * 2 + t);
                s = S * (0.005 + 0.008 * r) * (1.08 - v * 0.33);
                f = 0.5 + 0.48 * sin(0.5 * t + theta * 0.8 + wave * 3);
                o = 0.8 - 0.58 * v;
                b = 52 + 105 * (1 - v) + 110 * pow(0.5 + 0.5 * cos(4 * wave + v * 6 + t), 6);
            } else if (k === 3) {
                y = H * (portrait ? 0.325 : 0.52) + S * (band * 0.72 + wind * 1.3 + 0.28 * (0.6 - u));
                o = (0.12 + 0.72 * pow(high, 3)) * ease((portrait ? 0.74 - y / H : x / W - 0.13) * 3.1);
            } else if (k === 4) {
                y =
                    H * (0.49 + 0.49 * sin(wave - 0.84 + t * 0.32) * (0.93 + band * 0.7)) +
                    S * (0.72 * band + 0.33 * wind);
                o = (0.25 + 0.7 * high) * (0.045 + 0.955 * ease((abs(y / H - 0.502) - 0.145) * 5.9));
            } else {
                const l = 0.42 + 0.31 * band + 0.055 * sin(3 * wave + t + band);
                x = (portrait ? 0.5 : 0.7) * W + S * l * cos(wave + 0.14 * t) * 1.18;
                y = (portrait ? 0.329 : 0.477) * H + S * l * sin(wave + 0.14 * t) * 1.22;
                ang = wave - t * 0.3;
                o = (0.13 + 0.68 * pow(high, 3)) * ease((l - 0.26) * 7);
                s *= 0.79;
            }
            if (ambient) {
                s *= 1.23;
                ang += t * 0.7;
                y += S * (r - 0.5) * 0.57;
                o *= 0.55;
            }
        }
        a.x = x;
        a.y = y;
        a.z = z;
        a.ang = ang;
        a.f = f;
        a.s = s;
        a.b = b;
        a.o = o;
    }
    function paint(t) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        const age = t - entered,
            hit = t - burst;
        for (const d of tileList) {
            shape(scene, d, t, tmp);
            let m = ease((age - 0.25 * d.u - 0.12 * d.q) / 0.92);
            if (m < 1) {
                shape(prior, d, t, old);
                for (const key of ['x', 'y', 'z', 'ang', 'f', 's', 'b', 'o'])
                    tmp[key] = lerp(old[key], tmp[key], m);
            }
            const p = sin(PI * m) + sin(PI * clamp((hit - 0.26 * d.u) / 1.23));
            let x = tmp.x + S * (p * (d.r - 0.5) * 0.44 + handX * tmp.z * 0.1),
                y = tmp.y + S * (p * (d.q - 0.5) * 0.45 + handY * tmp.z * 0.1);
            d.x = x;
            d.y = y;
            d.z = tmp.z;
            d.ang = tmp.ang + p * 4 * d.r;
            d.s = tmp.s * (1 - 0.44 * p);
            d.f = clamp(tmp.f + 0.19 * sin(3 * t + d.u * 18 + d.v * 8) + 0.06 * d.r);
            d.b = tmp.b + 26 * (d.r - 0.5) + 48 * p;
            d.o = tmp.o * (1 - p * 0.28);
        }
        if (scene === 0 || scene === 5 || age < 1.3) tileList.sort((a, b) => a.z - b.z);
        for (const d of tileList) {
            const { x, y, ang } = d;
            if (x < -25 || y < -25 || x > W + 25 || y > H + 25 || d.o < 0.035) continue;
            const h = d.s * 0.5,
                ax = h * cos(ang),
                ay = h * sin(ang),
                bx = -ay * d.f,
                by = ax * d.f;
            ctx.globalAlpha = clamp(d.o);
            ctx.fillStyle = steel[max(8, min(255, round(d.b)))];
            ctx.beginPath();
            ctx.moveTo(x - ax - bx, y - ay - by);
            ctx.lineTo(x + ax - bx, y + ay - by);
            ctx.lineTo(x + ax + bx, y + ay + by);
            ctx.lineTo(x - ax + bx, y - ay + by);
            ctx.closePath();
            ctx.fill();
            if (h > 4.1 && d.f > 0.24 && d.b > 48) {
                ctx.strokeStyle = steel[min(255, round(d.b + 78))];
                ctx.lineWidth = 0.52;
                ctx.beginPath();
                ctx.moveTo(x - ax - bx, y - ay - by);
                ctx.lineTo(x + ax - bx, y + ay - by);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;
        if (scene === 2) {
            ctx.save();
            ctx.translate(W * (portrait ? 0.5 : 0.735), H * (portrait ? 0.294 : 0.483));
            ctx.globalAlpha = ease((age - 0.35) * 1.6);
            const rad = S * 0.259;
            for (let i = 0; i < 60; i++) {
                ctx.rotate(TAU / 60);
                const mark = !(i % 5);
                ctx.strokeStyle = mark ? '#e6edfe' : '#797e8a';
                ctx.lineWidth = mark ? 1.6 : 0.78;
                ctx.beginPath();
                ctx.moveTo(0, -rad);
                ctx.lineTo(0, -rad * (mark ? 0.89 : 0.965));
                ctx.stroke();
            }
            for (const [angle, length, color, w] of [
                [0, 0.83, '#eef1f7', 0.022],
                [((hour % 12) * PI) / 6, 0.61, '#b0d3ff', 0.034],
                [t * 0.105 + 1.6, 0.955, '#6d819f', 0.008],
            ]) {
                ctx.save();
                ctx.rotate(angle);
                ctx.strokeStyle = color;
                ctx.lineWidth = max(0.9, rad * w);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(0, rad * 0.1);
                ctx.lineTo(0, -rad * length);
                ctx.stroke();
                ctx.restore();
            }
            ctx.beginPath();
            ctx.arc(0, 0, rad * 0.042, 0, TAU);
            ctx.fillStyle = '#edf4ff';
            ctx.fill();
            ctx.restore();
        }
    }

    return {
        fit,
        paint,
        change(next, t, still) {
            prior = scene;
            scene = next;
            entered = still ? -50 : t;
            burst = -50;
        },
        scatter(t) {
            burst = t;
        },
        pointer(x, y) {
            handX = x / W - 0.5;
            handY = y / H - 0.5;
        },
    };
}
