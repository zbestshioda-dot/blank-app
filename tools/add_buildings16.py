"""Town buildings from tools/sheets/buildings16.webp (4 x 4, 16 Dec): Thai stilt house, house, noodle shop, cafe · grocery, bank,
school, hospital · police, fire station, library, town hall · flower shop, market hall, temple, bus stop.
Into the boxes the town uses (the _f version where there is one, as server/data.js picks it). Not used: stilt house, house, temple, bus stop.
    python3 tools/add_buildings16.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import os, sys; sys.path.insert(0, os.path.dirname(__file__)); from sheet16 import apply
apply('buildings16.webp', {'b_cafe2_f': 2, 'b_bakery': 3, 'b_cs1_f': 4, 'b_cs2_f': 4, 'b_cs4_f': 4, 'b_bank2_f': 5, 'b_school2_f': 6,
      'b_hospital2_f': 7, 'b_police2_f': 8, 'b_fire2_f': 9, 'b_library_f': 10, 'b_mayorhome': 11, 'b_flower2_f': 12, 'b_market2_f': 13})
