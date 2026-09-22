import urllib.request
import json
import re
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

dummy_records = []
real_records = []

for doc in documents:
    fields = doc.get("fields", {})
    doc_id = doc.get("name", "").split("/")[-1]
    name = fields.get("name", {}).get("stringValue", "")
    cls = fields.get("class", {}).get("stringValue", "")
    
    if re.match(r"^s\d+$", name, re.IGNORECASE):
        dummy_records.append((doc_id, name, cls))
    else:
        real_records.append((doc_id, name, cls))

print(f"Total Firestore documents: {len(documents)}")
print(f"Total dummy records: {len(dummy_records)}")
print(f"Total real records: {len(real_records)}")

print("\nSample dummy records (first 15):")
for r in dummy_records[:15]:
    print(f"ID: {r[0]}, Name: {r[1]}, Class: {r[2]}")
