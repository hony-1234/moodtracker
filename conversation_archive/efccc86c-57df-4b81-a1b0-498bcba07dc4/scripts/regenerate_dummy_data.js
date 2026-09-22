const fs = require('fs');
const path = require('path');

// Paths
const importedRosterPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\efccc86c-57df-4b81-a1b0-498bcba07dc4\\imported_roster.csv';
const newGoogleAccountsPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\brain\\efccc86c-57df-4b81-a1b0-498bcba07dc4\\scratch\\user_google_accounts_new.csv';
const dummyDataJsPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\student-points-system\\dummyData.js';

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

const importedContent = fs.readFileSync(importedRosterPath, 'utf8');
const googleContent = fs.readFileSync(newGoogleAccountsPath, 'utf8');

const importedRows = parseCSV(importedContent);
const googleRows = parseCSV(googleContent);

console.log(`Loaded ${importedRows.length} imported roster rows (RFID).`);
console.log(`Loaded ${googleRows.length} Google accounts rows (New).`);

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
    // Support either "Google App" or "Google App "
    const email = (row["Google App"] || row["Google App "] || row["Google App\r"] || "").trim().toLowerCase();
    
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

// Read existing dummyData.js to preserve everything else
const dummyDataJsContent = fs.readFileSync(dummyDataJsPath, 'utf8');

// We find const DEFAULT_GIFTS or const DEFAULT_TEACHERS or similar as the boundary
const giftsMarker = 'const DEFAULT_GIFTS =';
const giftsIndex = dummyDataJsContent.indexOf(giftsMarker);

if (giftsIndex === -1) {
    console.error("Could not find boundary 'const DEFAULT_GIFTS =' in dummyData.js!");
    process.exit(1);
}

const restOfFile = dummyDataJsContent.substring(giftsIndex);

const newFileContent = `// 默認數據集：如果本地 LocalStorage 為空，將使用此數據集初始化系統。
const DEFAULT_STUDENTS = ${JSON.stringify(mergedStudents, null, 4)};

${restOfFile}`;

fs.writeFileSync(dummyDataJsPath, newFileContent, 'utf8');
console.log(`Successfully rewrote ${dummyDataJsPath} with 100% updated student roster and exact seat numbers.`);
