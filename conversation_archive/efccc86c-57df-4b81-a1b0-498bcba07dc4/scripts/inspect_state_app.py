import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js"
log_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\state_declaration_log.txt"

with open(log_path, 'w', encoding='utf-8') as log_f:
    if not os.path.exists(filepath):
        log_f.write("app.js not found\n")
    else:
        with open(filepath, 'r', encoding='utf-8') as f:
            lines = f.readlines()
        for idx, line in enumerate(lines[:120]):
            log_f.write(f"Line {idx+1}: {line.strip()}\n")

print("Done! Check log at:", log_path)
