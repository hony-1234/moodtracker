# -*- coding: utf-8 -*-
import os

log_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\.system_generated\logs\transcript_full.jsonl"
out_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\firebase_extracted_raw.txt"

print("Searching full transcript log...")
with open(log_path, "r", encoding="utf-8") as f, open(out_path, "w", encoding="utf-8") as out:
    for line_idx, line in enumerate(f):
        if "apiKey" in line and ("AIzaSy" in line or "projectId" in line):
            out.write(f"=== MATCH AT LINE {line_idx} ===\n")
            out.write(line[:4000] + "\n\n")

print("Done writing findings to file!")
