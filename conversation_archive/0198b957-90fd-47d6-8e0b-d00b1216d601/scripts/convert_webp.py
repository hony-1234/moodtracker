import os
import sys
from PIL import Image

def convert_all():
    base_dir = r'C:\Users\Jerry\.gemini\antigravity\scratch\moodtracker\public'
    count = 0
    saved_bytes = 0

    for root, dirs, files in os.walk(base_dir):
        for f in files:
            if f.lower().endswith('.png'):
                png_path = os.path.join(root, f)
                webp_path = os.path.splitext(png_path)[0] + '.webp'
                try:
                    orig_sz = os.path.getsize(png_path)
                    # Convert only if webp doesn't exist or is older
                    if not os.path.exists(webp_path) or os.path.getmtime(webp_path) < os.path.getmtime(png_path):
                        with Image.open(png_path) as im:
                            im.save(webp_path, 'WEBP', quality=90, method=6)
                    webp_sz = os.path.getsize(webp_path)
                    diff = orig_sz - webp_sz
                    if diff > 0:
                        saved_bytes += diff
                        count += 1
                except Exception as e:
                    print(f'Error processing {png_path}: {e}', file=sys.stderr)

    print(f'Successfully processed images: {count} converted, total saved: {round(saved_bytes / (1024*1024), 2)} MB')

if __name__ == '__main__':
    convert_all()
