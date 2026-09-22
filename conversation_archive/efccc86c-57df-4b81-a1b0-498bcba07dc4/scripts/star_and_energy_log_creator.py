import os

files = [
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\index.html",
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js"
]

log_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\star_and_energy_log.txt"

with open(log_path, 'w', encoding='utf-8') as log_f:
    for filepath in files:
        log_f.write(f"=== Matches in {filepath} ===\n")
        if not os.path.exists(filepath):
            log_f.write(f"File not found: {filepath}\n")
            continue
            
        with open(filepath, 'r', encoding='utf-8') as f:
            lines = f.readlines()
        for idx, line in enumerate(lines):
            if "星星" in line or "能量" in line:
                log_f.write(f"Line {idx+1}: {line.strip()}\n")

print("Done! Check log at:", log_path)
