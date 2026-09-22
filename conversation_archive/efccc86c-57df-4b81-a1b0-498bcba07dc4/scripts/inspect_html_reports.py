import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\index.html"
with open(filepath, "r", encoding="utf-8") as f:
    html_content = f.read()

# Let's find the section with id="reports-screen" or similar
idx = html_content.find('id="reports-screen"')
if idx != -1:
    print("Found reports-screen around position:", idx)
    # Print 1500 characters around it
    start_pos = max(0, idx - 200)
    end_pos = min(len(html_content), idx + 2000)
    print(html_content[start_pos:end_pos])
else:
    print("reports-screen not found!")
