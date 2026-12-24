#!/bin/bash
# apartment pipeline: geometry -> lightmap atlas -> light bake -> web assets
# RE_WORK = scratch folder, EMBREE and OIDN = SDK folders, PY = python with bpy, numpy, scipy, opencv, pillow
set -e
HERE=$(cd "$(dirname "$0")" && pwd); export RE_WORK=${RE_WORK:-$HERE/../.work}; PY=${PY:-python3}; mkdir -p $RE_WORK/apt $RE_WORK/tex; A=$RE_WORK/apt
SAMPLES=${1:-128}; HALF=${2:-1}
$PY $HERE/build.py 2>&1 | grep -E "Error|Trace|line |sim|tris" || true
$PY $HERE/export.py 2>&1 | grep -E "Error|Trace|line |objs"
$PY $HERE/pack.py 4096; $PY $HERE/glb.py; $PY $HERE/layout.py
$PY -c "import json,os;d=os.environ['RE_WORK']+'/apt/';open(d+'spots.txt','w').write('\n'.join(' '.join(map(str,s)) for s in json.load(open(d+'col.json'))['spots']))"
g++ -O3 -march=native -ffast-math -fopenmp $HERE/bake.cpp -o $A/bake -I$EMBREE/include -I$OIDN/include -L$EMBREE/lib -L$OIDN/lib -lembree4 -lOpenImageDenoise -Wl,-rpath,$EMBREE/lib:$OIDN/lib
npx @gltf-transform/cli meshopt $A/apt_raw.glb $A/apt.glb --level high --quantization-volume scene --quantize-normal 12 --quantize-position 16 --quantize-texcoord 16 >/dev/null
cp $A/apt.glb $HERE/../../assets/apartment.glb; cp $A/mats.json $HERE/../../src/mats.json
(cd $A && stdbuf -oL ./bake $SAMPLES $HALF); $PY $HERE/encode.py; $PY $HERE/texout.py | tail -1
