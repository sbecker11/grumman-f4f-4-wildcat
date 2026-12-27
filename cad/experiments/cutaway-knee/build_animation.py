# The 3D viewer and page are shared by every design, so this runs the one build script: cad/build_animation.py
import pathlib, runpy
runpy.run_path(str(pathlib.Path(__file__).resolve().parents[2]/'build_animation.py'),run_name='__main__')
