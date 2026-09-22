const XLSX = require('xlsx');

const filePath = "C:/Users/Jerry/.gemini/antigravity/scratch/student-points-system/credit account.xlsx";
const wb = XLSX.readFile(filePath);
console.log("Sheet names:", wb.SheetNames);

const firstSheetName = wb.SheetNames[0];
const ws = wb.Sheets[firstSheetName];
const data = XLSX.utils.sheet_to_json(ws);
console.log(`\n--- First 5 rows of sheet: ${firstSheetName} ---`);
console.log(data.slice(0, 5));
console.log("\nRow 0 Keys:", Object.keys(data[0] || {}));
