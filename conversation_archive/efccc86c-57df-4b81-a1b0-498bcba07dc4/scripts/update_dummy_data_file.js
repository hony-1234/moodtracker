const fs = require('fs');
const path = require('path');

const dummyDataPath = "C:/Users/Jerry/.gemini/antigravity/scratch/student-points-system/dummyData.js";
const mergedStudentsPath = path.join(__dirname, 'merged_students.js');

const dummyContent = fs.readFileSync(dummyDataPath, 'utf8');
const mergedStudentsContent = fs.readFileSync(mergedStudentsPath, 'utf8');

// The mergedStudentsContent contains "const DEFAULT_STUDENTS = [ ... ];\n"
// We want to replace everything from "const DEFAULT_STUDENTS = [" to "];" right before the gifts declaration.
// Let's locate "const DEFAULT_STUDENTS = [" in dummyContent and finding where it ends.
// In our dummyData.js, let's check what follows DEFAULT_STUDENTS.
// We know that gifts follows DEFAULT_STUDENTS: "const DEFAULT_GIFTS = ["
const startMarker = "const DEFAULT_STUDENTS = [";
const endMarker = "const DEFAULT_GIFTS = [";

const startIndex = dummyContent.indexOf(startMarker);
const endIndex = dummyContent.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
    console.error("Could not find start or end marker in dummyData.js!");
    process.exit(1);
}

// Slice out the old DEFAULT_STUDENTS and put in the new one
const newDummyContent = dummyContent.slice(0, startIndex) + mergedStudentsContent + "\n" + dummyContent.slice(endIndex);

fs.writeFileSync(dummyDataPath, newDummyContent, 'utf8');
console.log("Successfully updated DEFAULT_STUDENTS inside dummyData.js!");
