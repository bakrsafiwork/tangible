// The product as simple 3D. Millimetres, y is up, it stands on y = 0, its front looks at +z.
// This one file is used three times: for the draft picture, for the fitting, and live on the page.
// It is a draft: shape and position have to be right, the beauty comes from the picture.

export const scene = {
	name: 'cup',
	ground: '#DAD5CC', // colour of the paper the product stands on, and of the page
	picture: [1600, 900],
	camera: {fov: 13, at: [0, 214, 640], to: [6, 28, 0]}, // long lens, from slightly above, like a product photograph
	light: [-0.62, 0.62, 0.48], // where the window is, seen from the product
	turn: 360, // how far a finger may turn it, in degrees to each side; 360 = all the way round
};

// the wall of the cup from the foot up: [radius, height]
const OUTSIDE = [[27, 0.6], [28.4, 0], [30.6, 0], [31.4, 0.8], [32.6, 4], [35.4, 12], [37.6, 22], [39, 34], [39.8, 48], [40.3, 62], [40.6, 74]];
const LIP = [[40.6, 74], [40.4, 75.6], [39.5, 76.4], [38.4, 76.1], [37.6, 74.8]];
export const INSIDE = [[37.6, 74.8], [37.2, 62], [36.6, 48], [35.6, 34], [33.6, 22], [30, 12.4], [22, 7.6], [10, 6.4], [0, 6.2]];
const CLAY = 15.5; // up to this height the clay is bare

/** Millilitres in the cup when it is filled up to this height. The page uses it: the model knows the answer. */
export const millilitres = (level) => {
	const wall = [...INSIDE].reverse(); let v = 0;
	for (let i = 1; i < wall.length; i++) {
		const [r0, y0] = wall[i - 1], [r1, y1] = wall[i]; if (level <= y0) break;
		const top = Math.min(level, y1), r = r0 + (r1 - r0) * (top - y0) / (y1 - y0); v += Math.PI / 3 * (r0 * r0 + r0 * r + r * r) * (top - y0);
	}
	return v / 1000;
};
export const levelFor = (ml) => { let a = 6.2, b = 74.8; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (millilitres(m) < ml) a = m; else b = m; } return (a + b) / 2; };

/** How wide the cup is at this height, and where its handle stands: the line on the page needs both. */
export const radiusAt = (y) => { for (let i = 3; i < OUTSIDE.length; i++) { const [r0, y0] = OUTSIDE[i - 1], [r1, y1] = OUTSIDE[i]; if (y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return OUTSIDE.at(-1)[0]; };
export const HANDLE = 90 - 0.42 * 180 / Math.PI;

export function build(T) {
	const cup = new T.Group();
	const curve = (points, n) => new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y))).getPoints(n);
	const turned = (points, material, name) => { const m = new T.Mesh(new T.LatheGeometry(points, 160), material); m.name = name; m.userData.round = true; cup.add(m); return m; };
	const clay = new T.MeshPhysicalMaterial({color: '#B08A66', roughness: 0.92, side: T.DoubleSide});
	const glaze = new T.MeshPhysicalMaterial({color: '#E9E4D8', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25, side: T.DoubleSide});

	const wall = curve(OUTSIDE, 120), cut = wall.findIndex((p) => p.y > CLAY && p.x > 32);
	turned(wall.slice(0, cut + 1), clay, 'foot');
	turned([...wall.slice(cut), ...curve(LIP, 14).slice(1)], glaze, 'body');
	turned(curve(INSIDE, 90), glaze, 'inside');

	// the handle: a flat ribbon of clay along a curve, thicker where it joins
	const path = new T.CatmullRomCurve3([[37.5, 62, 0], [50, 64.5, 0], [61, 57, 0], [63, 43, 0], [55, 29, 0], [44, 22.5, 0], [35, 20.5, 0]].map((p) => new T.Vector3(...p)), false, 'centripetal');
	const along = 90, round = 28, pos = [], idx = [], out = new T.Vector3(0, 0, 1);
	for (let i = 0; i <= along; i++) {
		const t = i / along, c = path.getPoint(t), d = path.getTangent(t), side = new T.Vector3().crossVectors(d, out).normalize(), join = Math.pow(Math.abs(2 * t - 1), 6);
		for (let j = 0; j < round; j++) {
			const a = j / round * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.75) * (6.4 + 2.4 * join), y = Math.sin(a) * (3.1 + 1.5 * join);
			pos.push(c.x + out.x * x + side.x * y, c.y + side.y * y, c.z + out.z * x + side.z * y);
		}
	}
	for (let i = 0; i < along; i++) for (let j = 0; j < round; j++) { const a = i * round + j, b = i * round + (j + 1) % round; idx.push(a, b, a + round, b, b + round, a + round); }
	const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
	const handle = new T.Mesh(g, glaze); handle.name = 'handle'; cup.add(handle);
	cup.rotation.y = -0.42; // the handle comes a little towards the viewer
	return cup;
}
