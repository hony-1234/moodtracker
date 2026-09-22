# -*- coding: utf-8 -*-
with open('index.html', 'r', encoding='utf-8') as f:
    for idx, line in enumerate(f):
        line_strip = line.strip()
        if 'column' in line_strip or 'grid' in line_strip or 'db-status-bar' in line_strip or 'sidebar' in line_strip or 'header' in line_strip:
            # print with line number, non-ascii stripped
            ascii_line = line_strip.encode('ascii', 'ignore').decode('ascii')
            if len(ascii_line) < 150:
                print(f"{idx+1}: {ascii_line}")
