import urllib.request
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

project_id = "credit12345"
base_url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students?pageSize=300"

documents = []
next_page_token = None

print("Fetching all students from Firestore...")
while True:
    url = base_url
    if next_page_token:
        url += f"&pageToken={next_page_token}"
        
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            docs = data.get("documents", [])
            documents.extend(docs)
            next_page_token = data.get("nextPageToken")
            if not next_page_token:
                break
    except Exception as e:
        print(f"Error: {e}")
        break

print(f"Total documents: {len(documents)}")

# Let's inspect class '2A'
class_2a_students = []
for doc in documents:
    fields = doc.get("fields", {})
    # Extract ID from document name or fields
    doc_name = doc.get("name", "")
    id_from_path = doc_name.split("/")[-1]
    
    cls = fields.get("class", {}).get("stringValue", "")
    name = fields.get("name", {}).get("stringValue", "")
    num = fields.get("number", {}).get("stringValue", "")
    year = fields.get("year", {}).get("stringValue", "")
    points = fields.get("points", {}).get("integerValue", "0")
    
    if cls == "2A":
        class_2a_students.append({
            "doc_id": id_from_path,
            "name": name,
            "number": num,
            "year": year,
            "points": points
        })

print(f"\nStudents in Class 2A ({len(class_2a_students)} found):")
# Sort by number/name
class_2a_students.sort(key=lambda s: (s["number"], s["name"]))
for s in class_2a_students:
    print(f"Doc ID: {s['doc_id']}, Name: {s['name']}, Number: {s['number']}, Year: {s['year']}, Points: {s['points']}")
