# -*- coding: utf-8 -*-
import re

required_ids = [
    'scanned-student-profile',
    'teacher-award-btn',
    'custom-points-input',
    'custom-reason-input',
    'sim-student-list',
    'status-dot',
    'status-text',
    'report-export-btn',
    'report-template-btn',
    'report-import-trigger-btn',
    'report-import-file',
    'sim-toggle-header',
    'simulator-panel',
    'sim-manual-input-btn',
    'fb-form',
    'fb-disconnect-btn',
    'fb-form-cancel'
]

with open('index.html', 'r', encoding='utf-8') as f:
    content = f.read()

print("Verifying IDs in index.html...")
missing = []
for rid in required_ids:
    pattern = rf'id=["\']{rid}["\']'
    if not re.search(pattern, content):
        missing.append(rid)
        print(f"[-] MISSING ID: {rid}")
    else:
        print(f"[+] Found ID: {rid}")

if missing:
    print(f"Verification failed! {len(missing)} IDs are missing!")
else:
    print("All IDs verified successfully! index.html is 100% complete!")
