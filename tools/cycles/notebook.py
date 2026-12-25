"""Writes the Colab notebook: python tools/cycles/notebook.py colab-g4/Interactive_3D_Tour_Cycles_G4.ipynb"""
import json, sys
C = []
md = lambda s: C.append(dict(cell_type='markdown', metadata={}, source=s.strip('\n')))
def code(title, s): C.append(dict(cell_type='code', metadata=dict(cellView='form'), execution_count=None, outputs=[], source=f'#@title {title}\n' + s.strip('\n')))

md("""
# Interactive 3D Tour: final renderings with Cycles on a G4

**Status: not yet run on a G4.** The code was tried on an ordinary processor at small sizes. Nobody has rendered the final pictures yet.

This notebook renders the apartment with Blender Cycles and packs the result so that it can be unzipped over the site folder. The tour then shows a path-traced panorama wherever a visitor stands still in a room.

**Before you start**

1. *Runtime > Change runtime type > G4 GPU*, then *Save*. (An A100 or L4 works too, only slower.)
2. Have `colab-kit.zip` ready. It lies next to this notebook in the folder `colab-g4`.
3. Run the cells from top to bottom, one after the other. Nothing is published anywhere: the result is a ZIP that you download.

The session costs compute units while it is connected, also when nothing runs. The last cell disconnects it.
""")
code('1. Is the graphics card there?', """
import shutil, subprocess
card = shutil.which('nvidia-smi') and subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total,driver_version', '--format=csv,noheader'], capture_output=True, text=True).stdout
print(card or 'No graphics card. Choose Runtime > Change runtime type > G4 GPU and run this cell again.')
""")
code('2. Upload colab-kit.zip', """
import os, zipfile, glob
WORK = os.environ.get('KIT_WORK', '/content/tour'); os.makedirs(WORK, exist_ok=True); os.chdir(WORK)
kit = next(iter(glob.glob('/content/colab-kit*.zip') + glob.glob(WORK + '/colab-kit*.zip')), None)
if not kit:
    from google.colab import files
    kit = next(iter(files.upload()))
zipfile.ZipFile(kit).extractall(WORK); print('\\n'.join(sorted(os.listdir(WORK))))
""")
code('3. Install Blender 5.3 as a Python module (about 2 minutes)', """
import os, subprocess, sys
PY = WORK + '/blender/bin/python'
if not os.path.exists(PY):
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'uv'], check=True)
    subprocess.run([sys.executable, '-m', 'uv', 'venv', '-q', '--python', '3.13', WORK + '/blender'], check=True)
subprocess.run([sys.executable, '-m', 'uv', 'pip', 'install', '-q', '--python', PY, 'bpy==5.3.1', 'numpy', 'pillow', 'opencv-python-headless'], check=True)
subprocess.run('apt-get -qq install -y libxi6 libxxf86vm1 libxfixes3 libxrender1 libxkbcommon0 libsm6 libgl1 libegl1 > /dev/null 2>&1', shell=True)
print(subprocess.run([PY, '-c', 'import bpy; print("Blender", bpy.app.version_string)'], capture_output=True, text=True).stdout.strip() or 'Blender did not start')

def render(line):  # runs render.py and shows what it says as it goes
    p = subprocess.Popen([PY, WORK + '/render.py', *line.split(), *os.environ.get('KIT_EXTRA', '').split()], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    for s in p.stdout:
        if not s.startswith(('Fra:', 'Saved:', 'Read ', '0')): print(s, end='')
    if p.wait(): raise SystemExit('render.py stopped, see the lines above')
""")
code('4. Test picture and time estimate (about 1 minute)', """
render('test')
from IPython.display import Image, display
display(Image(WORK + '/out/test.jpg', width=900))
""")
md("""
Look at the test picture: the living room at sunset, clean and without noise. The lines above say which card is used (it should be OPTIX with the name of the card) and how long the next two cells will take at most.
""")
code('5. Panoramas: 9 rooms, midday, sunset and night, 8192 x 4096', """
SAMPLES = 512  #@param {type:"integer"}
render(f'panoramas --samples {SAMPLES}')
""")
md("""
If the connection breaks, run cells 1 to 3 and then 5 again: finished panoramas are kept as long as the machine is the same one. To be safe, run cell 7 with Google Drive in between.
""")
code('6. Optional: single large pictures for your own use (the page shows photos and does not need them)', """
SAMPLES = 768  #@param {type:"integer"}
render(f'stills --samples {SAMPLES}')
""")
code('7. Look at the result, pack it and download it', """
import shutil, glob
TO_DRIVE = False  #@param {type:"boolean"}
shots = sorted(glob.glob(WORK + '/out/assets/pano/*_58_m.webp'))[:3] + sorted(glob.glob(WORK + '/out/assets/stills/home.webp'))
for s in shots: display(Image(s, width=900))
z = shutil.make_archive(WORK + '/cycles-renders', 'zip', WORK + '/out', 'assets'); print(z, round(os.path.getsize(z) / 1e6), 'MB')
try:
    if TO_DRIVE:
        from google.colab import drive
        drive.mount('/content/drive'); shutil.copy(z, '/content/drive/MyDrive/cycles-renders.zip'); shutil.make_archive('/content/drive/MyDrive/cycles-large-pictures', 'zip', WORK + '/out', 'large'); print('In your Drive: cycles-renders.zip and cycles-large-pictures.zip')
    else:
        from google.colab import files
        files.download(z)
except ImportError: pass
""")
md("""
**Back to the site.** Unzip `cycles-renders.zip` over the site folder, so that its `assets` folder merges with the one that is there. Open the site through a small web server (`npx serve .`) and stand still in a room: within a second the picture turns into the rendering. To get the stand-alone HTML with the renderings inside, run `npm install && node tools/standalone.mjs`; it becomes large, so for the web the folder is the better choice.
""")
code('8. Finish: disconnect, so that no more compute units are used', """
try:
    from google.colab import runtime; runtime.unassign()
except ImportError: print('not in Colab')
""")
nb = dict(nbformat=4, nbformat_minor=5, metadata=dict(accelerator='GPU', colab=dict(name='Interactive 3D Tour, Cycles on a G4', provenance=[], machine_shape='hm'), kernelspec=dict(name='python3', display_name='Python 3'), language_info=dict(name='python')), cells=[dict(c, id=f'c{i}') for i, c in enumerate(C)])
json.dump(nb, open(sys.argv[1], 'w'), indent=1, ensure_ascii=False); print(sys.argv[1], len(C), 'cells')
