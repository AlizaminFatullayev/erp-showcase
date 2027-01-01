"""
Step 2 of 3. Works out from the geometry what holds what: which screws pass through a part,
which nut sits on which screw, and the direction each piece leaves in.

    python3 -I scripts/cad/2_take_apart.py work/ scripts/cad/<machine>.rules.json

Writes work/tree.json. Tool access is not checked: a screw counts as free even where
a wrench would need another cover off first.
"""
import collections, json, re, sys
import numpy as np
from scipy.spatial import cKDTree

work, rules = sys.argv[1], json.load(open(sys.argv[2]))
d = json.load(open(work + "/parts.json")); Z = np.load(work + "/mesh.npz")
P, I = Z["P"], Z["I"]
protos, insts = d["protos"], d["insts"]
rng = np.random.default_rng(1)

def clean(s):
    s = re.sub(r":\d+$", "", s)
    while True:
        t = re.sub(r"\s*(\(\d+\)|v\d+)\s*$", "", s).strip()
        if t == s: return s
        s = t

def samples(k, step):
    """Points spread over a part's surface, about `step` mm apart."""
    p = protos[str(k)]; v = P[p["v"][0]:p["v"][1]]; t = I.reshape(-1)[p["i"][0]:p["i"][1]].reshape(-1, 3)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    n = int(min(260000, max(200, area.sum() / step ** 2)))
    i = rng.choice(len(t), n, p=area / area.sum()); r = rng.random((n, 2)); f = r.sum(1) > 1; r[f] = 1 - r[f]
    return np.vstack([a[i] + (b[i] - a[i]) * r[:, :1] + (c[i] - a[i]) * r[:, 1:], v])

# Bought units made of several solids count as one piece.
units, index = [], {}
for n, i in enumerate(insts):
    key, name = None, None
    for depth, part in enumerate(i["path"]):
        for rx, label in rules["units"].items():
            if key is None and re.search(rx, part): key, name = tuple(i["path"][:depth + 1]), label
    path = list(key[:-1]) if key else i["path"]
    key = key or ("single", n)
    if key not in index:
        index[key] = len(units)
        units.append(dict(name=name or clean(protos[str(i["proto"])]["name"]), path=path, solids=[]))
    units[index[key]]["solids"].append(i)

cloud = {}
def world(u, step=1.0):
    out = []
    for s in u["solids"]:
        k = s["proto"]
        if k not in cloud: cloud[k] = samples(k, step)
        m = np.array(s["m"]).reshape(3, 4); out.append(cloud[k] @ m[:, :3].T + m[:, 3])
    return np.vstack(out)

def info(u):
    for r in rules["parts"]:
        if re.search(r["match"], u["name"]) and (len(r.get("size", [])) == 0 or r["size"][0] <= max(protos[str(s["proto"])]["size"] for s in u["solids"]) <= r["size"][1]): return r
    return {}

pts = [world(u) for u in units]
lo, hi = np.array([p.min(0) for p in pts]), np.array([p.max(0) for p in pts])
for u, p in zip(units, pts):
    r = info(u); u["kind"] = r.get("kind", "part"); u["ref"] = r.get("ref"); u["label"] = r.get("label", u["name"]); u["colour"] = r.get("colour"); u["centre"] = (p.min(0) + p.max(0)) / 2
    for g in rules["groups"]:
        if any(re.search(g["match"], x) for x in u["path"] + [""]): u["group"] = g["id"]; break

def axis(u):
    """Screw axis, pointing out of the head: the end with the wider cross-section."""
    k = u["solids"][0]; p = protos[str(k["proto"])]; v = P[p["v"][0]:p["v"][1]]; c = v.mean(0)
    a = np.argmax(v.max(0) - v.min(0)); mid = (v.max(0) + v.min(0)) / 2; r = np.linalg.norm(np.delete(v - mid, a, 1), axis=1)
    L = (v[:, a].max() - v[:, a].min()); up = r[v[:, a] > v[:, a].max() - L * .1].max(); down = r[v[:, a] < v[:, a].min() + L * .1].max()
    e = np.zeros(3); e[a] = 1 if up > down else -1
    m = np.array(k["m"]).reshape(3, 4); return m[:, :3] @ e, m[:, :3] @ mid + m[:, 3]

trees = {}
def near(i, j, limit):
    if (lo[i] - limit > hi[j]).any() or (lo[j] - limit > hi[i]).any(): return False
    if j not in trees: trees[j] = cKDTree(pts[j])
    q = pts[i] if len(pts[i]) < 6000 else pts[i][rng.choice(len(pts[i]), 6000, replace=False)]
    return bool((trees[j].query(q, distance_upper_bound=limit)[0] < limit).sum() > 3)

screws = [i for i, u in enumerate(units) if u["kind"] == "screw"]
for u in units: u["needs"], u["axis"] = set(), None
for s in screws:
    a, c = axis(units[s]); units[s]["axis"] = a
    for j, u in enumerate(units):
        if j == s or u["kind"] == "screw" or not near(s, j, 1.1): continue
        u["needs"].add(s)
        if u["axis"] is None and u["kind"] != "part": u["axis"] = -a if u["kind"] == "nut" else a
# Nuts and washers clamp what they touch, through their screw. A nut on a stud holds the part by itself.
for n, u in enumerate(units):
    if u["kind"] not in ("slot-nut", "nut", "washer"): continue
    for j, w in enumerate(units):
        if w["kind"] == "part" and near(n, j, 1.1): w["needs"] |= u["needs"] or {n}
# Press fits and shafts, which no screw gives away, are named in the rules.
for u in units:
    after = info(u).get("after")
    if after: u["needs"] |= {j for j, w in enumerate(units) if w is not u and w["group"] == u["group"] and re.search(after, w["label"])}
centre = (lo.min(0) + hi.max(0)) / 2
groups = {g["id"]: g for g in rules["groups"]}
gc = {g: np.mean([u["centre"] for u in units if u["group"] == g], 0) for g in {u["group"] for u in units}}
order = {g["id"]: n for n, g in enumerate(rules["groups"])}
out = []
for n, u in enumerate(units):
    out_of = u["centre"] - gc[u["group"]]
    if u["axis"] is None:
        held = [units[s]["axis"] for s in u["needs"] if units[s]["axis"] is not None]
        if held:
            keys = collections.Counter(tuple(np.round(np.abs(h)).astype(int)) for h in held); k = np.array(keys.most_common(1)[0][0], float)
            side = sum(np.sign(h @ k) for h in held); u["axis"] = k * (np.sign(side) or np.sign(out_of @ k) or 1)
        else:
            k = np.zeros(3); a = int(np.argmax(np.abs(u["centre"] - centre))); k[a] = np.sign((u["centre"] - centre)[a]) or 1; u["axis"] = k
    spread = u["axis"] * (out_of @ u["axis"]) * (1.5 if u["kind"] != "part" else 1.1) + out_of * .35 + np.array(groups[u["group"]].get("explode", [0, 0, 0]), float)
    if u["kind"] == "screw": spread = spread + u["axis"] * 55
    out.append(dict(id=f"p{n:03d}", name=u["label"], kind=u["kind"], group=u["group"], ref=u["ref"], colour=u["colour"], needs=[f"p{s:03d}" for s in sorted(u["needs"])],
        axis=[round(float(x), 3) for x in u["axis"]], spread=[round(float(x), 1) for x in spread], solids=[dict(proto=s["proto"], m=s["m"]) for s in u["solids"]]))
json.dump(dict(parts=out, size=(hi.max(0) - lo.min(0)).tolist(), centre=centre.tolist(), floor=float(lo[:, 2].min()), groups=rules["groups"], machine=rules["machine"]), open(work + "/tree.json", "w"))
print(len(out), "pieces;", collections.Counter(p["kind"] for p in out)); free = [p for p in out if p["kind"] == "part" and not p["needs"]]
print("held by nothing:", collections.Counter(p["name"] for p in free)); print("no part number:", collections.Counter(p["name"] for p in out if not p["ref"]))
