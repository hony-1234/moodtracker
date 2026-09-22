// find_mismatch.js
const fs = require('fs');

const code = fs.readFileSync('C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\student-points-system\\app.js', 'utf8');

let line = 1;
let col = 1;
let inBacktick = false;
let inDoubleQuote = false;
let inSingleQuote = false;
let stack = [];

for (let i = 0; i < code.length; i++) {
    const char = code[i];
    
    if (char === '\n') {
        line++;
        col = 1;
    } else {
        col++;
    }
    
    // Simple quote states (not handles escape chars fully, but good enough)
    if (char === '`' && !inDoubleQuote && !inSingleQuote) {
        if (code[i-1] !== '\\') {
            inBacktick = !inBacktick;
        }
    } else if (char === '"' && !inBacktick && !inSingleQuote) {
        if (code[i-1] !== '\\') {
            inDoubleQuote = !inDoubleQuote;
        }
    } else if (char === "'" && !inBacktick && !inDoubleQuote) {
        if (code[i-1] !== '\\') {
            inSingleQuote = !inSingleQuote;
        }
    }
    
    if (!inBacktick && !inDoubleQuote && !inSingleQuote) {
        if (char === '{' || char === '(' || char === '[') {
            stack.push({ char, line, col, index: i });
        } else if (char === '}' || char === ')' || char === ']') {
            if (stack.length === 0) {
                console.log(`Unmatched closing char '${char}' at line ${line}, col ${col}`);
            } else {
                const last = stack.pop();
                const matches = { '}': '{', ')': '(', ']': '[' };
                if (last.char !== matches[char]) {
                    console.log(`Mismatch! Expected closing for '${last.char}' from line ${last.line}, col ${last.col}, but got '${char}' at line ${line}, col ${col}`);
                }
            }
        }
    }
}

console.log("Parsing complete. Remaining unclosed elements in stack:", stack.length);
if (stack.length > 0) {
    console.log("Top 5 unclosed items:");
    console.log(stack.slice(-5));
}
console.log("In backtick?", inBacktick);
console.log("In double quote?", inDoubleQuote);
console.log("In single quote?", inSingleQuote);
