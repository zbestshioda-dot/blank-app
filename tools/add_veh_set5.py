"""🏛️ the elected mayor's limousine from tools/sheets/veh5_1.jpg (magenta bg, one row: side facing RIGHT / front / back).
    python3 tools/add_veh_set5.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import add_veh_set4 as V
V.SHEETS = {1: ['mlimo']}; V.WIDTH = {'mlimo': 150}
_sheet = V.sheet; V.sheet = lambda n: _sheet(n, 'veh5', (.51, .755))
if __name__ == '__main__':
    V.main()
