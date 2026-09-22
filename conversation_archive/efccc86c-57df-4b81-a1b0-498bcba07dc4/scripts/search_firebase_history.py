# -*- coding: utf-8 -*-
import json
import re

log_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\.system_generated\logs\transcript_full.jsonl"

print("Searching full untruncated transcript for schoolcreditsystem and adjacent lines...")
with open(log_path, 'r', encoding='utf-8') as f:
    for line_idx, line in enumerate(f):
        if "schoolcreditsystem" in line:
            print(f"=== Match at line {line_idx} ===")
            # Let's extract around the word
            idx = line.find("schoolcreditsystem")
            start = max(0, idx - 300)
            end = min(len(line), idx + 1000)
            print(line[start:end].encode('ascii', 'ignore').decode('ascii'))
            print("-" * 50)
