"""Street props from tools/sheets/props.webp (4 x 4, 16 Dec): street lamp, bench, signpost, postbox · bin, potted plant, fountain,
food cart · notice board, bike rack, hydrant, lantern post · parasol table, fruit basket, crates, spirit house.
Narrow lamp boxes (lamp, lamp3, o_lamp) keep the old art: the new lamp is too wide for them.
    python3 tools/add_props.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import os, sys; sys.path.insert(0, os.path.dirname(__file__)); from sheet16 import apply
apply('props.webp', {'x_lamppost': 0, 'bench': 1, 'o_bench': 1, 'x_bench': 1, 'signpost': 2, 'o_signarrow': 2, 'postbox': 3, 'o_mailbox': 3,
      'bin_green': 4, 'bin_grey': 4, 'bin_blue': 4, 'o_bin': 4, 'o_bin_green': 4, 'o_bin_blue': 4, 'fountain': 6, 'o_fountain': 6, 'o_fountain2': 6,
      'cart': 7, 'cartstall': 7, 'noticeboard': 8, 'o_noticeboard': 8, 'o_bikerack': 9, 'hydrant': 10, 'o_hydrant': 10, 'o_lantern': 11,
      'parasol': 12, 'o_parasol': 12, 'o_parasol2': 12, 'x_fruit': 13, 'crate': 14, 'x_crate': 14, 'xt_spirit': 15, 'hy_spirit': 15})
