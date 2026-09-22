# -*- coding: utf-8 -*-
import csv
import os
import random

csv_path = r"C:\Users\Jerry\.gemini\antigravity\brain\efccc86c-57df-4b81-a1b0-498bcba07dc4\scratch\expected_roster.csv"
output_js_path = r"C:\Users\Jerry\.gemini\antigravity\scratch\student-points-system\dummyData.js"

students = []

with open(csv_path, 'r', encoding='utf-8-sig') as f:
    reader = csv.DictReader(f)
    for row in reader:
        class_name = row.get("班別", "").strip()
        class_num = row.get("班號", "").strip()
        try:
            # Format class number to 2 digits padded
            class_num = f"{int(class_num):02d}"
        except ValueError:
            pass
        eng_name = row.get("英名姓名", "").strip()
        chi_name = row.get("中文姓名", "").strip()
        student_no = row.get("學生編號", "").strip()
        card_id = row.get("Card ID", "").strip()
        barcode = row.get("BarCode", "").strip()
        
        if not chi_name:
            chi_name = eng_name # Fallback to English name if Chinese is empty
            
        # Determine P.1 to P.6 based on Class first char
        year = "P.1"
        if class_name:
            first_char = class_name[0]
            if first_char in "123456":
                year = f"P.{first_char}"
                
        # Card ID / id
        student_id = card_id if card_id else barcode
        
        # Build default email
        email = f"{student_no.lower()}@gmail.com" if student_no else ""
        
        # Clean slate: set starting points and redeemed to 0
        points = 0
        redeemed = 0
        
        student_obj = {
            "id": student_id,
            "name": chi_name,
            "class": class_name,
            "number": class_num,
            "year": year,
            "points": points,
            "redeemed": redeemed,
            "email": email,
            "studentNum": student_no,
            "barcode": barcode
        }
        students.append(student_obj)

print(f"Parsed {len(students)} students.")

# Read existing DEFAULT_GIFTS and other parts of dummyData.js
# Or write them cleanly as standard templates
js_content = """// 默認數據集：如果本地 LocalStorage 為空，將使用此數據集初始化系統。
const DEFAULT_STUDENTS = [
"""

for s in students:
    js_content += f'    {{ id: "{s["id"]}", name: "{s["name"]}", class: "{s["class"]}", number: "{s["number"]}", year: "{s["year"]}", points: {s["points"]}, redeemed: {s["redeemed"]}, email: "{s["email"]}", studentNum: "{s["studentNum"]}", barcode: "{s["barcode"]}" }},\n'

# Remove last comma and newline
if students:
    js_content = js_content.rstrip(",\n") + "\n"

js_content += "];\n\n"

js_content += """const DEFAULT_GIFTS = [
    {
        id: "gift-1",
        name: "精裝繪圖本套裝",
        description: "精裝硬皮視覺日記，附贈 12 支專業素描鉛筆與高級美術橡皮擦。",
        cost: 150,
        stock: 12,
        image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-2",
        name: "多功能硬殼減壓筆袋",
        description: "防震雙層設計，內置超大容量網格分類收納格，耐磨耐髒。",
        cost: 80,
        stock: 25,
        image: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-3",
        name: "智能護眼 LED 閱讀夾燈",
        description: "USB 充電式多功能夾燈，支持三檔亮度無頻閃調光，適合自修室 or 床頭使用。",
        cost: 120,
        stock: 15,
        image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-4",
        name: "人體工學護脊減重書包",
        description: "超輕量防水面料，具備人體工學背部熱護脊承托系統與電腦收納插袋。",
        cost: 450,
        stock: 5,
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-5",
        name: "圖書館專用靜音無線滑鼠",
        description: "2.4G 雙模便攜式充電滑鼠，靜音微動按鍵設計，敲擊無噪音不擾人。",
        cost: 200,
        stock: 10,
        image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-6",
        name: "RGB 立體聲高清電競耳機",
        description: "親膚透氣大耳罩，配備主動降噪麥克風與 50mm 大發聲單元，音質立體震撼。",
        cost: 350,
        stock: 8,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-7",
        name: "不鏽鋼真空保溫運動水壺",
        description: "750ml 食品級雙層 304 不鏽鋼保溫瓶，長效保溫保冷達 24 小時。",
        cost: 180,
        stock: 18,
        image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80&w=400"
    },
    {
        id: "gift-8",
        name: "STEAM 創意機械積木套裝",
        description: "精細齒輪驅動聯動拼裝玩具，鍛煉空間邏輯思维與動手實踐能力。",
        cost: 250,
        stock: 6,
        image: "https://images.unsplash.com/photo-1581822261290-991b38693d1b?auto=format&fit=crop&q=80&w=400"
    }
];

const DEFAULT_TRANSACTIONS = [];

// 班級及年級元數據（用於下拉篩選與報表）
const CLASSES_LIST = [
    "1A", "1B", "1C",
    "2A", "2B", "2C", "2D",
    "3A", "3B", "3C", "3D",
    "4A", "4B", "4C", "4D",
    "5A", "5B", "5C", "5D",
    "6A", "6B", "6C", "6D"
];
const YEARS_LIST = ["P.1", "P.2", "P.3", "P.4", "P.5", "P.6"];

// 導出至全局瀏覽器窗口
window.DEFAULT_STUDENTS = DEFAULT_STUDENTS;
window.DEFAULT_GIFTS = DEFAULT_GIFTS;
window.DEFAULT_TRANSACTIONS = DEFAULT_TRANSACTIONS;
window.CLASSES_LIST = CLASSES_LIST;
window.YEARS_LIST = YEARS_LIST;
"""

with open(output_js_path, "w", encoding="utf-8") as out:
    out.write(js_content)

print("dummyData.js has been successfully over-written!")
