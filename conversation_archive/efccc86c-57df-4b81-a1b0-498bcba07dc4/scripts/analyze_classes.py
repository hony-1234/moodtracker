import json
import re

# Let's read dummyData.js
with open(r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\dummyData.js", "r", encoding="utf-8") as f:
    text = f.read()

# Let's extract DEFAULT_STUDENTS
# It starts with window.DEFAULT_STUDENTS = [ or const DEFAULT_STUDENTS = [
match = re.search(r"DEFAULT_STUDENTS\s*=\s*(\[.*?\]);", text, re.DOTALL)
if match:
    students_json_text = match.group(1)
    # Since it's a JS object list, it might have unquoted keys or comments. Let's look for how many items or matches are there.
    all_students_ids = re.findall(r"id:\s*\"([^\"]+)\"", students_json_text)
    print(f"Total students count in dummyData.js DEFAULT_STUDENTS: {len(all_students_ids)}")
else:
    print("Could not parse DEFAULT_STUDENTS directly via regex.")

# Let's read the students from state.students by looking at what's in the actual app.js loading or index.html if we can, 
# or just printing some statistics about what's defined in the window.
# Wait! Let's print out the classes and counts of students defined in dummyData.js by parsing the text with regex.
# Each student item looks like: { id: "...", name: "...", class: "...", number: "...", year: "..." }
student_pattern = re.compile(r"\{\s*id:\s*\"([^\"]+)\",\s*name:\s*\"([^\"]+)\",\s*class:\s*\"([^\"]+)\",\s*number:\s*\"([^\"]+)\",\s*year:\s*\"([^\"]+)\"")
matches = student_pattern.findall(text)
print(f"Matched {len(matches)} students in dummyData.js")

class_counts = {}
for m in matches:
    cls = m[2]
    class_counts[cls] = class_counts.get(cls, 0) + 1

print("\nClass counts in dummyData.js:")
for cls in sorted(class_counts.keys()):
    print(f"Class {cls}: {class_counts[cls]} students")
