import openpyxl
from collections import Counter
import json
import os

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"
out_json_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\roster_report.json"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    students = []
    for idx, r in enumerate(rows):
        # We check if both Column 1 (Card ID) and Column 2 (Account ID) are populated
        if len(r) > 2 and r[1] is not None and r[2] is not None:
            # Skip header if it is a header
            if r[1] == "學生卡 ID" or r[2] == "學生姓名":
                continue
            card_id = str(r[1]).strip()
            student_no = str(r[2]).strip()
            class_name = str(r[3]).strip() if r[3] is not None else "1A"
            class_num = str(r[4]).strip() if r[4] is not None else "00"
            grade = str(r[5]).strip() if r[5] is not None else "1"
            email = str(r[6]).strip() if r[6] is not None else ""
            status = str(r[0]).strip() if r[0] is not None else ""
            
            students.append({
                "index": idx + 1,
                "card_id": card_id,
                "student_no": student_no,
                "class_name": class_name,
                "class_num": class_num,
                "grade": grade,
                "email": email,
                "status": status
            })
            
    # Calculate statistics
    total_students = len(students)
    
    # 1. Duplicates check
    card_ids = [s["card_id"] for s in students]
    student_nos = [s["student_no"] for s in students]
    
    card_id_counts = Counter(card_ids)
    student_no_counts = Counter(student_nos)
    
    duplicate_card_ids = {k: v for k, v in card_id_counts.items() if v > 1}
    duplicate_student_nos = {k: v for k, v in student_no_counts.items() if v > 1}
    
    # 2. Class distribution
    classes = [s["class_name"] for s in students]
    class_counts = Counter(classes)
    
    # 3. Grade distribution
    grades = [s["grade"] for s in students]
    grade_counts = Counter(grades)
    
    # 4. Status distribution
    statuses = [s["status"] for s in students]
    status_counts = Counter(statuses)
    
    # 5. Email domain distribution
    domains = [s["email"].split("@")[-1] if "@" in s["email"] else "No Email" for s in students]
    domain_counts = Counter(domains)
    
    report = {
        "total_students": total_students,
        "duplicate_card_ids": duplicate_card_ids,
        "duplicate_student_nos": duplicate_student_nos,
        "grade_distribution": dict(sorted(grade_counts.items())),
        "class_distribution": dict(sorted(class_counts.items())),
        "status_distribution": dict(status_counts),
        "email_domain_distribution": dict(domain_counts)
    }
    
    with open(out_json_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
        
    print("SUCCESS")
    
except Exception as e:
    # Safe output
    print(f"ERROR: {str(e)}")
