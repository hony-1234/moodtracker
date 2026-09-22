import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\index.html"
with open(filepath, "r", encoding="utf-8") as f:
    lines = f.readlines()

out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\search_index_html.txt"

with open(out_path, "w", encoding="utf-8") as out:
    for idx, line in enumerate(lines):
        if "id=" in line or "class=" in line or "report" in line.lower() or "tab" in line:
            out.write(f"Line {idx+1}: {line.strip()}\n")
            
print("Search index.html completed.")
