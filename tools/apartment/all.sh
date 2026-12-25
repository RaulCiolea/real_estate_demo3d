#!/bin/bash
# apartment pipeline: textures -> geometry -> lightmap atlas -> light bake -> web assets        all.sh [samples] [1: full size, 2: half size]
# RE_WORK = scratch folder, EMBREE and OIDN = SDK folders, PY = python with bpy, numpy, scipy, opencv, pillow
set -eo pipefail   # a step that fails stops the run, it must not go on with old geometry
HERE=$(cd "$(dirname "$0")" && pwd); export RE_WORK=${RE_WORK:-$HERE/../.work}; PY=${PY:-python3}; mkdir -p $RE_WORK/apt $RE_WORK/tex; A=$RE_WORK/apt
SAMPLES=${1:-256}; HALF=${2:-1}
# the surfaces and the prints on the walls are drawn once; delete RE_WORK/tex to draw them again after a change of tex.c or art.py
if [ ! -f $RE_WORK/tex/art_c.png ]; then gcc -O3 -march=native -ffast-math -fopenmp $HERE/../textures/tex.c -o $RE_WORK/tex/tex -lm; (cd $RE_WORK/tex && ./tex); $PY $HERE/art.py; fi
$PY $HERE/build.py 2>&1 | { grep -E "Error|Trace|line |sim|tris" || true; }
$PY $HERE/export.py 2>&1 | { grep -E "Error|Trace|line |objs" || true; }
$PY $HERE/pack.py 4096; $PY $HERE/glb.py; $PY $HERE/layout.py
$PY -c "import json,os;d=os.environ['RE_WORK']+'/apt/';open(d+'spots.txt','w').write('\n'.join(' '.join(map(str,s)) for s in json.load(open(d+'col.json'))['spots']))"
g++ -O3 -march=native -ffast-math -fopenmp $HERE/bake.cpp -o $A/bake -I$EMBREE/include -I$OIDN/include -L$EMBREE/lib -L$OIDN/lib -lembree4 -lOpenImageDenoise -Wl,-rpath,$EMBREE/lib:$OIDN/lib
npx --yes -p @gltf-transform/cli gltf-transform meshopt $A/apt_raw.glb $A/apt.glb --level high --quantization-volume scene --quantize-normal 12 --quantize-position 16 --quantize-texcoord 16 >/dev/null
cp $A/apt.glb $HERE/../../assets/apartment.glb; cp $A/mats.json $HERE/../../src/mats.json
(cd $A && stdbuf -oL ./bake $SAMPLES $HALF); $PY $HERE/encode.py; $PY $HERE/texout.py | tail -1; $PY $HERE/../textures/phone.py
(cd $HERE/../.. && npm run build)
