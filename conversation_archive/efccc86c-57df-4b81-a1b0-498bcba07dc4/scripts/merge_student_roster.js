const fs = require('fs');
const path = require('path');

// Helper to parse simple CSV
function parseCSV(content) {
    const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return [];
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/^\uFEFF/, '')); // strip BOM if present
    const rows = [];
    
    for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length < headers.length) continue;
        
        const row = {};
        headers.forEach((h, idx) => {
            row[h] = parts[idx] || "";
        });
        rows.push(row);
    }
    return rows;
}

const importedRosterPath = path.join(__dirname, '../imported_roster.csv');
const googleAccountsPath = path.join(__dirname, 'user_google_accounts.csv');

const importedContent = fs.readFileSync(importedRosterPath, 'utf8');
const googleContent = fs.readFileSync(googleAccountsPath, 'utf8');

const importedRows = parseCSV(importedContent);
const googleRows = parseCSV(googleContent);

console.log(`Loaded ${importedRows.length} imported roster rows.`);
console.log(`Loaded ${googleRows.length} Google accounts rows.`);

// Build map of studentNum -> Card ID, BarCode
const cardMap = new Map();
importedRows.forEach(row => {
    const sNum = (row["學生編號"] || "").trim().toLowerCase();
    if (sNum) {
        cardMap.set(sNum, {
            cardId: (row["Card ID"] || "").trim(),
            barcode: (row["BarCode"] || "").trim()
        });
    }
});

// Helper to normalize Year
function normalizeYear(className) {
    const prefix = className.charAt(0);
    return `P.${prefix}`;
}

// Build new DEFAULT_STUDENTS
const mergedStudents = [];
googleRows.forEach(row => {
    const sNum = (row["學生編號"] || "").trim().toLowerCase();
    const chName = (row["中文姓名"] || "").trim();
    const enName = (row["英文姓名"] || "").trim();
    const cls = (row["班別"] || "").trim();
    const numRaw = (row["學號"] || "").trim();
    const email = (row["Google App"] || row["Google App "] || "").trim().toLowerCase();
    
    if (!sNum || !chName) return;
    
    const num = numRaw.padStart(2, '0');
    const year = normalizeYear(cls);
    
    let id = "";
    let barcode = "";
    
    const cardInfo = cardMap.get(sNum);
    const fallbackId = "20" + sNum.substring(1);
    
    if (cardInfo) {
        id = cardInfo.cardId || cardInfo.barcode || fallbackId;
        barcode = cardInfo.barcode || fallbackId;
    } else {
        id = fallbackId;
        barcode = fallbackId;
    }
    
    mergedStudents.push({
        id: id,
        name: chName,
        nameEn: enName,
        class: cls,
        number: num,
        year: year,
        points: 0,
        redeemed: 0,
        email: email,
        studentNum: sNum,
        barcode: barcode
    });
});

console.log(`Generated ${mergedStudents.length} merged student records.`);

// Write the output as JS block
const outputJsPath = path.join(__dirname, 'merged_students.js');
const jsContent = `const DEFAULT_STUDENTS = ${JSON.stringify(mergedStudents, null, 4)};\n`;
fs.writeFileSync(outputJsPath, jsContent, 'utf8');
console.log(`Saved merged student code block to ${outputJsPath}`);
