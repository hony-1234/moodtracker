// test_daily_interest.js
// Test script for verifying the compound interest system logic in the Student Points System.

const getLocalDateString = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

// Mock application state
const state = {
    students: [
        { id: "s1", name: "Alice", points: 100, interestLastCredited: "2026-08-30" },
        { id: "s2", name: "Bob", points: 50, interestLastCredited: "2026-09-02" } // Bob is already up-to-date
    ],
    transactions: []
};

// Core interest processor simulation
async function testProcessDailyInterest(todayStr) {
    let changed = false;
    
    for (const student of state.students) {
        if (!student.interestLastCredited) {
            student.interestLastCredited = todayStr;
            changed = true;
            continue;
        }
        
        if (student.interestLastCredited < todayStr) {
            let tempPoints = student.points;
            let studentChanged = false;
            
            let currentDateCursor = new Date(student.interestLastCredited + "T00:00:00");
            while (getLocalDateString(currentDateCursor) < todayStr) {
                currentDateCursor.setDate(currentDateCursor.getDate() + 1);
                const dayStr = getLocalDateString(currentDateCursor);
                
                const txId = `tx-interest-${student.id}-${dayStr}`;
                const txExists = state.transactions.some(t => t.id === txId);
                
                if (!txExists) {
                    const interest = Math.round(tempPoints * 0.01);
                    if (interest > 0) {
                        tempPoints += interest;
                        
                        const tx = {
                            id: txId,
                            studentId: student.id,
                            studentName: student.name,
                            points: interest,
                            timestamp: dayStr + "T12:00:00Z"
                        };
                        state.transactions.push(tx);
                    }
                    student.points = tempPoints;
                    student.interestLastCredited = dayStr;
                    studentChanged = true;
                } else {
                    student.interestLastCredited = dayStr;
                    studentChanged = true;
                }
            }
            if (studentChanged) {
                changed = true;
            }
        }
    }
    return changed;
}

async function runTests() {
    console.log("=== RUNNING DAILY INTEREST TESTS ===");
    
    // Simulate Bob (up to date) and Alice (needs 3 days of interest: Aug 31, Sep 1, Sep 2)
    // Starting: Alice points = 100
    // Day 1 (Aug 31): 100 * 1.01 = 101. Points added: 1.
    // Day 2 (Sep 01): 101 * 1.01 = 102.01 -> 102. Points added: 1.
    // Day 3 (Sep 02): 102 * 1.01 = 103.02 -> 103. Points added: 1.
    // Expected Alice points = 103. Expected Bob points = 50 (no interest added since Bob is updated on Sep 2).
    
    const today = "2026-09-02";
    const changed = await testProcessDailyInterest(today);
    
    console.log("Execution complete. Database changed?", changed);
    console.log("Alice modern points:", state.students[0].points, "(Expected: 103)");
    console.log("Bob modern points:", state.students[1].points, "(Expected: 50)");
    console.log("Generated Transactions count:", state.transactions.length, "(Expected: 3)");
    console.log("Transactions logged:");
    console.log(JSON.stringify(state.transactions, null, 2));
    
    // Assertion validation
    if (state.students[0].points === 103 && state.students[1].points === 50 && state.transactions.length === 3) {
        console.log("✅ ALL INTEREST TESTS PASSED SUCCESSFULY!");
    } else {
        console.error("❌ TEST FAILED. Points or Transactions count mismatch.");
        process.exit(1);
    }
}

runTests();
