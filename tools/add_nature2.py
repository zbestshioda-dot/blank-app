"""Small nature pieces from tools/sheets/nature2.webp (4 x 4, painted set 16 Dec; cleaned with defringe_yellow.py): mossy rock, rocks,
boulder, stump · log, mushrooms, red mushroom, firewood · wildflowers, marigold, sunflower, water hyacinth · bamboo, cactus, hay bale, leaves.
    python3 tools/add_nature2.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import os, sys; sys.path.insert(0, os.path.dirname(__file__)); from sheet16 import apply
apply('nature2.webp', {'rock': 0, 'tx_rock': 1, 'xf_lrock': 2, 'xf_lrock_s': 0, 'xf_lrock_b': 1, 'stump': 3, 'x_mushroom': 5, 'tx_mush': 6,
      'firewood': 7, 'hay': 14, 'hay2': 14})
