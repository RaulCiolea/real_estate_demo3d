#!/bin/bash
# renders the three sky domes; sun directions in the city frame (x east, y up, z south)
# arguments of ./sky: file, sun x y z, cloud cover, hour (0 noon, 1 sunset, 2 night), wind x z, width, cloud density, high clouds, size of the low clouds
set -e; HERE=$(cd "$(dirname "$0")" && pwd); C=$RE_WORK/city; g++ -O3 -march=native -ffast-math -fopenmp $HERE/sky.cpp -o $C/sky; cd $C; S=${1:-4096}
./sky noon.f32 -.4947 .508 .7047 .42 0 0 0 $S .5 1.1 3000; ./sky set.f32 -.8661 .1392 .4801 .10 1 52000 17000 $S .4 1.1; ./sky night.f32 -.35 .5 -.6 .28 2 3000 9000 $S .7 1; ${PY:-python3} $HERE/sky.py
