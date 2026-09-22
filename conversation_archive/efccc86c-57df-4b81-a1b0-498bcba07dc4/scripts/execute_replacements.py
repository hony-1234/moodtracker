import os

files = [
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\index.html",
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js",
    r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\styles.css"
]

log_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\replacement_log.txt"

with open(log_path, 'w', encoding='utf-8') as log_f:
    for filepath in files:
        if not os.path.exists(filepath):
            log_f.write(f"File not found: {filepath}\n")
            continue
            
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            
        count = content.count("能量星")
        if count > 0:
            new_content = content.replace("能量星", "積點")
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(new_content)
            log_f.write(f"Successfully replaced {count} instances of '能量星' with '積點' in {filepath}\n")
        else:
            log_f.write(f"No instances of '能量星' found in {filepath}\n")

print("Replacement complete! Checked logs at:", log_path)
