"""Build a double-sided, skinned relief mesh from the transparent dragon plate."""
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from scipy.spatial.transform import Rotation

assets = Path(__file__).resolve().parents[1] / "public/assets/dragon"
art = Image.open(assets / "sheriff.webp").convert("RGBA")
grid = art.resize((256, 171), Image.Resampling.LANCZOS)
alpha = np.asarray(grid)[:, :, 3]
height, width = alpha.shape
inside = alpha > 55
depth = distance_transform_edt(inside)
# Follow the spine from the center of the lowest coil to the skull.
spine = np.array([(298,288),(393,284),(431,246),(356,244),(270,260),
                  (170,252),(160,207),(210,178),(292,187),(379,180),
                  (402,138),(383,90),(335,68),(282,66),(233,76),(165,91)])
def world(x, y):
    return np.array([(x / 480 - .5) * 3, (.5 - y / 320) * 2, 0.])

bones = np.array([world(x,y) for x,y in spine])
rest = bones.copy()
rest[1:] -= bones[:-1]
coords, uv, indices, joints, weights = [], [], [], [], []
index = {}
for y, x in zip(*np.where(inside)):
    p = world(x / (width - 1) * 480, y / (height - 1) * 320)
    dist = np.linalg.norm(bones[:, :2] - p[:2], axis=1)
    near = np.argsort(dist)[:4]
    influence = np.exp(-(dist[near] - dist[near[0]]) / .093)
    index[y,x] = len(coords)
    thickness = (.025 + .025 * np.sqrt(depth[y,x]))
    for side in (1, -1):
        coords.append([*p[:2], thickness * side])
        uv.append([x/(width-1), y/(height-1)])
        joints.append(near)
        weights.append(influence / influence.sum())
# Join the two surfaces along all silhouette edges.
edges = set()
for y,x in index:
    for tri in [((y,x),(y+1,x),(y,x+1)), ((y,x+1),(y+1,x),(y+1,x+1))]:
        if not all(v in index for v in tri):
            continue
        a,b,c = [index[v] for v in tri]
        indices.extend([a,b,c,a+1,c+1,b+1])
        for i,j in ((a,b),(b,c),(c,a)):
            if (j,i) in edges:
                edges.remove((j,i))
            else:
                edges.add((i,j))
for i,j in edges:
    indices.extend([i,i+1,j,j,i+1,j+1])

binary = bytearray()
views, accessors = [], []
def view(blob):
    while len(binary) % 4:
        binary.append(0)
    views.append(dict(buffer=0,byteOffset=len(binary),byteLength=len(blob)))
    binary.extend(blob)
    return len(views)-1

def accessor(values, dtype, kind, limits=False):
    array = np.asarray(values, dtype=dtype)
    spec = dict(bufferView=view(array.tobytes()),componentType={"<f4":5126,"<u2":5123,"<u4":5125}[dtype],
                count=len(array),type=kind)
    if limits:
        spec.update(min=np.atleast_1d(array.min(axis=0)).tolist(),max=np.atleast_1d(array.max(axis=0)).tolist())
    accessors.append(spec)
    return len(accessors)-1

positions = accessor(coords,"<f4","VEC3",True)
tex = accessor(uv,"<f4","VEC2")
joint = accessor(joints,"<u2","VEC4")
weight = accessor(weights,"<f4","VEC4")
faces = accessor(indices,"<u4","SCALAR")
inverse = np.tile(np.eye(4), (len(bones),1,1))
inverse[:,3,:3] = -bones
bind = accessor(inverse.reshape((-1,16)),"<f4","MAT4")
nodes = [dict(name="Sheriff serpent",mesh=0,skin=0)]
for i, t in enumerate(rest):
    node = dict(name=f"Spine {i+1}", translation=t.tolist())
    if i+1<len(bones):
        node["children"]=[i+2]
    nodes.append(node)
times = np.linspace(0, 1, 25)
clock = accessor(times,"<f4","SCALAR",True)
channels, samplers = [], []
for i in range(len(bones)):
    # Phase delay along the spine makes the coil follow the head.
    phase = 2*np.pi*times - (len(bones)-i)*.18
    amplitudes = np.array([.052,.044,.035]) * (.55 + .45*i/len(bones))
    angles = np.column_stack((np.sin(phase),np.cos(phase),np.sin(phase+.85))) * amplitudes
    rotation = Rotation.from_euler("xyz",angles).as_quat()
    samplers.append(dict(input=clock,output=accessor(rotation,"<f4","VEC4"),interpolation="LINEAR"))
    channels.append(dict(sampler=i,target=dict(node=i+1,path="rotation")))
doc = dict(asset=dict(version="2.0",generator="Sheriff dragon relief rig"),scene=0,scenes=[dict(nodes=[0,1])],
           nodes=nodes,skins=[dict(inverseBindMatrices=bind,joints=list(range(1,len(bones)+1)),skeleton=1)],
           meshes=[dict(primitives=[dict(attributes=dict(POSITION=positions,TEXCOORD_0=tex,JOINTS_0=joint,WEIGHTS_0=weight),
           indices=faces,material=0)])],materials=[dict(doubleSided=True,alphaMode="MASK",alphaCutoff=.18,
           extensions={"KHR_materials_unlit":{}},pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))],
           textures=[dict(extensions={"EXT_texture_webp":dict(source=0)})],
           images=[dict(bufferView=view((assets/"sheriff.webp").read_bytes()),mimeType="image/webp")],
           animations=[dict(name="Coil",samplers=samplers,channels=channels)],extensionsUsed=["KHR_materials_unlit","EXT_texture_webp"],
           extensionsRequired=["EXT_texture_webp"],bufferViews=views,accessors=accessors,buffers=[dict(byteLength=len(binary))])
header=json.dumps(doc,separators=(",",":")).encode()
header+=b" "*(-len(header)%4)
binary.extend(b"\0"*(-len(binary)%4))
(assets/"serpent.glb").write_bytes(struct.pack("<4sIIII",b"glTF",2,28+len(header)+len(binary),len(header),0x4e4f534a)+header+
                                  struct.pack("<II",len(binary),0x004e4942)+binary)

