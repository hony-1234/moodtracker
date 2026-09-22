import re
import sys

sys.stdout.reconfigure(encoding='utf-8')

with open(r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\dummyData.js", "r", encoding="utf-8") as f:
    text = f.read()

student_pattern = re.compile(r"\{\s*id:\s*\"([^\"]+)\",\s*name:\s*\"([^\"]+)\",\s*class:\s*\"([^\"]+)\",\s*number:\s*\"([^\"]+)\",\s*year:\s*\"([^\"]+)\"")
matches = student_pattern.findall(text)

mismatches = []
for m in matches:
    sid, name, cls, num, year = m
    # Year prefix e.g. "P.1" should match class prefix e.g. "1" in "1A"
    expected_year_num = cls[0] # e.g. '1'
    # Year e.g. 'P.1'
    year_num_match = re.search(r"\d+", year)
    if year_num_match:
        year_num = year_num_match.group(0)
        if expected_year_num != year_num:
            mismatches.append((sid, name, cls, year))

print(f"Total mismatched students: {len(mismatches)}")
for m in mismatches[:20]:
    print(f"Student ID: {m[0]}, Name: {m[1]}, Class: {m[2]}, Year: {m[3]}")
