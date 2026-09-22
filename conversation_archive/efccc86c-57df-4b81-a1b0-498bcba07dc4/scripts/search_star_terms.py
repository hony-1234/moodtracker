import re

files = [
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\index.html",
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js",
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\styles.css"
]

for filepath in files:
    print(f"=== Matches in {filepath} ===")
    with open(filepath, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    for idx, line in enumerate(lines):
        if "能量星" in line:
            print(f"Line {idx+1}: {line.strip()}")
