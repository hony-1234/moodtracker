import openpyxl
import json
import urllib.request
import urllib.error

filepath = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\credit account.xlsx"
project_id = "credit12345"

def get_year_by_class(class_name):
    first_char = class_name[0] if class_name else ""
    if first_char == "1": return "一年級"
    elif first_char == "2": return "二年級"
    elif first_char == "3": return "三年級"
    elif first_char == "4": return "四年級"
    elif first_char == "5": return "五年級"
    elif first_char == "6": return "六年級"
    else: return "其他"

try:
    wb = openpyxl.load_workbook(filepath, data_only=True)
    sheet = wb.active
    rows = list(sheet.iter_rows(values_only=True))
    
    students_to_delete = []
    students_to_upload = []
    
    for idx, r in enumerate(rows):
        if len(r) > 2 and r[1] is not None and r[2] is not None:
            # Column 1 (gc1-251004) is what we used in the previous seed
            old_card_id = str(r[1]).strip()
            
            # Column 10 (20251004) is the true RFID Card ID
            val10 = r[10] if len(r) > 10 else None
            if val10 is not None:
                new_card_id = str(val10).strip()
            else:
                # Reconstruct missing ones based on pattern: "20" + col1[4:]
                new_card_id = "20" + old_card_id[4:]
                
            student_no = str(r[2]).strip()
            class_name = str(r[3]).strip() if r[3] is not None else "1A"
            if class_name == "5c":
                class_name = "5C"
                
            year = get_year_by_class(class_name)
            
            students_to_delete.append(old_card_id)
            students_to_upload.append({
                "id": new_card_id,
                "name": student_no,
                "class": class_name,
                "points": 0,
                "redeemed": 0,
                "year": year
            })
            
    print(f"Parsed {len(students_to_upload)} students.")
    
    # 1. Delete old documents (with gc1- IDs)
    print("Deleting 628 old 'gc1-' documents from Firestore...")
    delete_success = 0
    delete_fail = 0
    for i, old_id in enumerate(students_to_delete):
        url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students/{old_id}"
        req = urllib.request.Request(url, method="DELETE")
        try:
            with urllib.request.urlopen(req) as response:
                delete_success += 1
        except urllib.error.HTTPError as e:
            delete_fail += 1
            if delete_fail <= 5:
                print(f"Failed to delete {old_id}: {e.read().decode('utf-8')}")
                
        if (i + 1) % 100 == 0 or (i + 1) == len(students_to_delete):
            print(f"Delete Progress: {i + 1}/{len(students_to_delete)} deleted. Success: {delete_success}, Fail: {delete_fail}")
            
    # 2. Upload new documents (with true RFID IDs)
    print("\nUploading 628 correct RFID documents to Firestore...")
    upload_success = 0
    upload_fail = 0
    for i, s in enumerate(students_to_upload):
        doc_id = s["id"]
        url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students/{doc_id}"
        
        payload = {
            "fields": {
                "id": {"stringValue": s["id"]},
                "name": {"stringValue": s["name"]},
                "class": {"stringValue": s["class"]},
                "points": {"integerValue": "0"},
                "redeemed": {"integerValue": "0"},
                "year": {"stringValue": s["year"]}
            }
        }
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="PATCH")
        
        try:
            with urllib.request.urlopen(req) as response:
                upload_success += 1
        except urllib.error.HTTPError as e:
            upload_fail += 1
            if upload_fail <= 5:
                print(f"Failed to upload {doc_id}: {e.read().decode('utf-8')}")
                
        if (i + 1) % 100 == 0 or (i + 1) == len(students_to_upload):
            print(f"Upload Progress: {i + 1}/{len(students_to_upload)} uploaded. Success: {upload_success}, Fail: {upload_fail}")
            
    print(f"\nCompleted!\nDeleted: {delete_success} (Failed: {delete_fail})\nUploaded: {upload_success} (Failed: {upload_fail})")

except Exception as e:
    print(f"Error: {e}")
