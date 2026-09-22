import csv
import re
import json
import sys

# Set standard output to UTF-8
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

# Paths
expected_csv_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\expected_roster.csv"
dummy_data_js_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\dummyData.js"
report_txt_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\comparison_report.txt"

# 1. Parse expected CSV
expected_students = {}
with open(expected_csv_path, mode='r', encoding='utf-8-sig') as f:
    reader = csv.DictReader(f)
    for row in reader:
        class_name = row['班別'].strip().upper()
        number = row['班號'].strip()
        try:
            num_val = str(int(number))
        except ValueError:
            num_val = number
            
        eng_name = row['英名姓名'].strip().upper()
        chi_name = row['中文姓名'].strip()
        student_num = row['學生編號'].strip().lower()
        card_id = row['Card ID'].strip()
        barcode = row['BarCode'].strip()
        
        expected_students[student_num] = {
            "class": class_name,
            "number": num_val,
            "eng_name": eng_name,
            "name": chi_name,
            "studentNum": student_num,
            "cardId": card_id,
            "barcode": barcode
        }

# 2. Parse dummyData.js DEFAULT_STUDENTS
with open(dummy_data_js_path, mode='r', encoding='utf-8') as f:
    js_content = f.read()

match = re.search(r'const DEFAULT_STUDENTS = \[(.*?)\];', js_content, re.DOTALL)
if not match:
    print("Error: Could not locate DEFAULT_STUDENTS array in dummyData.js")
    exit(1)

array_str = match.group(1)
students_in_js = {}
for line in array_str.splitlines():
    line = line.strip()
    if not line or not line.startswith('{'):
        continue
    student_dict = {}
    pairs = re.findall(r'(\w+):\s*(?:"([^"]*)"|(\d+)|([a-zA-Z0-9_.-]+))', line)
    for pair in pairs:
        key = pair[0]
        val = pair[1] or pair[2] or pair[3]
        student_dict[key] = val
        
    if 'studentNum' in student_dict:
        students_in_js[student_dict['studentNum'].lower()] = student_dict

# Compare student lists
mismatches = []
missing_in_js = []
extra_in_js = []

for stud_num, exp in expected_students.items():
    if stud_num not in students_in_js:
        missing_in_js.append(exp)
        continue
    
    js = students_in_js[stud_num]
    diffs = {}
    if exp['name'] != js.get('name'):
        diffs['name'] = (exp['name'], js.get('name'))
    if exp['class'] != js.get('class'):
        diffs['class'] = (exp['class'], js.get('class'))
    
    norm_exp_id = exp['cardId'].lstrip('0') if exp['cardId'] else exp['barcode']
    norm_js_id = js.get('id', '').lstrip('0')
    if norm_exp_id != norm_js_id:
        diffs['id'] = (norm_exp_id, norm_js_id)
        
    if diffs:
        mismatches.append((exp, diffs))

for stud_num in students_in_js:
    if stud_num not in expected_students:
        extra_in_js.append(students_in_js[stud_num])

# Write report
with open(report_txt_path, 'w', encoding='utf-8') as rf:
    rf.write(f"Total students in Excel CSV: {len(expected_students)}\n")
    rf.write(f"Total students in dummyData.js: {len(students_in_js)}\n\n")
    
    rf.write(f"Missing in dummyData.js: {len(missing_in_js)}\n")
    for m in missing_in_js:
        rf.write(f"  - {m['studentNum']}: {m['name']} ({m['class']})\n")
        
    rf.write(f"\nExtra in dummyData.js: {len(extra_in_js)}\n")
    for m in extra_in_js:
        rf.write(f"  - {m.get('studentNum')}: {m.get('name')} ({m.get('class')})\n")
        
    rf.write(f"\nField Mismatches: {len(mismatches)}\n")
    for exp, diffs in mismatches:
        rf.write(f"  - {exp['studentNum']} ({exp['name']}):\n")
        for key, (exp_v, js_val) in diffs.items():
            rf.write(f"    * {key}: Excel='{exp_v}' vs JS='{js_val}'\n")

print(f"Comparison report generated at {report_txt_path}")
print(f"Total CSV: {len(expected_students)} | Total JS: {len(students_in_js)}")
print(f"Missing in JS: {len(missing_in_js)}")
print(f"Extra in JS: {len(extra_in_js)}")
print(f"Mismatches: {len(mismatches)}")
