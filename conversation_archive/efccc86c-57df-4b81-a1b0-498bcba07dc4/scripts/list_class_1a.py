import urllib.request
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

project_id = "credit12345"
url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/students?pageSize=300"

documents = []
next_page_token = None

while True:
    try:
        req = urllib.request.Request(url if not next_page_token else f"{url}&pageToken={next_page_token}", headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode('utf-8'))
            documents.extend(data.get("documents", []))
            next_page_token = data.get("nextPageToken")
            if not next_page_token:
                break
    except Exception as e:
        print(f"Error: {e}")
        break

class_1a = []
for doc in documents:
    fields = doc.get("fields", {})
    doc_id = doc.get("name", "").split("/")[-1]
    cls = fields.get("class", {}).get("stringValue", "")
    name = fields.get("name", {}).get("stringValue", "")
    num = fields.get("number", {}).get("stringValue", "")
    year = fields.get("year", {}).get("stringValue", "")
    points = fields.get("points", {}).get("integerValue", "0")
    
    if cls == "1A":
        class_1a.append({
            "doc_id": doc_id,
            "name": name,
            "number": num,
            "year": year,
            "points": points
        })

print(f"Students in Class 1A ({len(class_1a)} found):")
for s in sorted(class_1a, key=lambda x: (x["number"], x["name"])):
    print(f"Doc ID: {s['doc_id']}, Name: {s['name']}, Number: {s['number']}, Year: {s['year']}, Points: {s['points']}")
