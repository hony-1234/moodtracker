import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\app.js"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\search_rendering.txt"

with open(filepath, "r", encoding="utf-8") as f:
    lines = f.readlines()

with open(out_path, "w", encoding="utf-8") as out:
    out.write("Searching for student rendering elements in app.js:\n")
    for idx, line in enumerate(lines):
        if "scanned" in line.lower() or "student-info" in line or "class" in line or "points" in line:
            # Let's output matching lines with context
            out.write(f"Line {idx+1}: {line.strip()}\n")
            
print("Search completed. Output saved to search_rendering.txt.")
