# -*- coding: utf-8 -*-
import os
import sys
from collections import deque
from PIL import Image

def make_transparent_mascot(src_path, dst_path):
    img = Image.open(src_path).convert('RGBA')
    w, h = img.size
    pix = img.load()
    
    bg_mask = [[False]*h for _ in range(w)]
    queue = deque()
    
    def is_bg_pixel(r, g, b):
        brightness = (r + g + b) / 3.0
        spread = max(r, g, b) - min(r, g, b)
        return brightness > 185 and spread < 45
    
    # Outer border seeds
    for x in range(w):
        for y in [0, h - 1]:
            r, g, b, a = pix[x, y]
            if is_bg_pixel(r, g, b) and not bg_mask[x][y]:
                bg_mask[x][y] = True
                queue.append((x, y))
                
    for y in range(h):
        for x in [0, w - 1]:
            r, g, b, a = pix[x, y]
            if is_bg_pixel(r, g, b) and not bg_mask[x][y]:
                bg_mask[x][y] = True
                queue.append((x, y))
                
    while queue:
        cx, cy = queue.popleft()
        for dx, dy in [(-1,0), (1,0), (0,-1), (0,1)]:
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < w and 0 <= ny < h and not bg_mask[nx][ny]:
                r, g, b, a = pix[nx, ny]
                if is_bg_pixel(r, g, b):
                    bg_mask[nx][ny] = True
                    queue.append((nx, ny))

    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    out_pix = out.load()
    
    for x in range(w):
        for y in range(h):
            if not bg_mask[x][y]:
                # Check if it borders a background pixel to do 1px edge smoothing
                has_bg_neighbor = False
                for dx, dy in [(-1,0), (1,0), (0,-1), (0,1)]:
                    bx, by = x + dx, y + dy
                    if 0 <= bx < w and 0 <= by < h and bg_mask[bx][by]:
                        has_bg_neighbor = True
                        break
                r, g, b, a = pix[x, y]
                if has_bg_neighbor and ((r + g + b)/3.0 > 175):
                    # soft alpha on outer edge
                    out_pix[x, y] = (r, g, b, 140)
                else:
                    out_pix[x, y] = (r, g, b, 255)
                
    bbox = out.getbbox()
    if bbox:
        pad = 12
        crop_box = (
            max(0, bbox[0] - pad),
            max(0, bbox[1] - pad),
            min(w, bbox[2] + pad),
            min(h, bbox[3] + pad)
        )
        out = out.crop(crop_box)
        
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    out.save(dst_path, 'PNG')
    print('Successfully processed:', os.path.basename(dst_path), 'Size:', out.size)

if __name__ == '__main__':
    base_public = r'C:\Users\Jerry\.gemini\antigravity\scratch\moodtracker\public'
    # Also save in public/mascots/costumes and public/學校圖檔/吉祥物/costumes for clean path resolution
    targets = [
        (
            r'C:\Users\Jerry\.gemini\antigravity\brain\0198b957-90fd-47d6-8e0b-d00b1216d601\.user_uploaded\media_1789092958113.png',
            os.path.join(base_public, 'mascots', 'costumes', 'enen_scientist.png')
        ),
        (
            r'C:\Users\Jerry\.gemini\antigravity\brain\0198b957-90fd-47d6-8e0b-d00b1216d601\.user_uploaded\media_1789092975194.png',
            os.path.join(base_public, 'mascots', 'costumes', 'enen_astronaut.png')
        ),
        (
            r'C:\Users\Jerry\.gemini\antigravity\brain\0198b957-90fd-47d6-8e0b-d00b1216d601\enen_chef_1789093230756.png',
            os.path.join(base_public, 'mascots', 'costumes', 'enen_chef.png')
        ),
        (
            r'C:\Users\Jerry\.gemini\antigravity\brain\0198b957-90fd-47d6-8e0b-d00b1216d601\enen_artist_1789093259458.png',
            os.path.join(base_public, 'mascots', 'costumes', 'enen_artist.png')
        ),
    ]

    for src, dst in targets:
        make_transparent_mascot(src, dst)
        # Also copy to 學校圖檔/吉祥物/costumes
        dst_chinese = dst.replace(os.path.join('mascots', 'costumes'), os.path.join('學校圖檔', '吉祥物', 'costumes'))
        os.makedirs(os.path.dirname(dst_chinese), exist_ok=True)
        Image.open(dst).save(dst_chinese, 'PNG')
        print('Mirrored to:', os.path.basename(dst_chinese))
