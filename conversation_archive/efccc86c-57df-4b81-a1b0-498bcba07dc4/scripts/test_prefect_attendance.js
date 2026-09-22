// Unit test for Prefect Duty Attendance matching and grace period calculation
const assert = require('assert');

// Mock data structures
const mockSchedules = [
    {
        day: 1, // Monday
        location: "前座禮堂",
        startTime: "07:45",
        graceMinutes: 5,
        studentId: "20261002",
        studentName: "陳樂暄"
    },
    {
        day: 1, // Monday
        location: "前座一樓",
        startTime: "13:00",
        graceMinutes: 10,
        studentId: "20261004",
        studentName: "陳詩語"
    }
];

function checkPrefectDuty(studentId, location, timeStr, dayOfWeek) {
    let matchedSched = mockSchedules.find(s => s.studentId === studentId && s.location === location && s.day === dayOfWeek);
    let isDemoMatch = false;
    
    if (!matchedSched) {
        matchedSched = mockSchedules.find(s => s.studentId === studentId && s.location === location);
        if (matchedSched) {
            isDemoMatch = true;
        }
    }
    
    let status = "常規報到";
    let delayMinutes = 0;
    let schedTimeStr = "--";
    
    if (matchedSched) {
        schedTimeStr = matchedSched.startTime;
        const [schedHour, schedMin] = matchedSched.startTime.split(':').map(Number);
        
        const [currentHour, currentMin] = timeStr.split(':').map(Number);
        
        const currentTotalMinutes = currentHour * 60 + currentMin;
        const schedTotalMinutes = schedHour * 60 + schedMin;
        const grace = matchedSched.graceMinutes || 5;
        
        if (currentTotalMinutes <= schedTotalMinutes + grace) {
            status = "準時";
        } else {
            status = "遲到";
            delayMinutes = currentTotalMinutes - schedTotalMinutes;
        }
    }
    
    return {
        status,
        schedTimeStr,
        delayMinutes,
        isDemoMatch
    };
}

// Running Test Cases
console.log("=== 🛡️ RUNNING UNIT TESTS FOR PREFECT DUTY ATTENDANCE ALGORITHM ===");

// 1. Precise Match: On-Time check
const t1 = checkPrefectDuty("20261002", "前座禮堂", "07:48", 1);
assert.strictEqual(t1.status, "準時");
assert.strictEqual(t1.isDemoMatch, false);
console.log("✅ Test 1 Passed: 07:48 is on-time for 07:45 schedule with 5m grace.");

// 2. Precise Match: On-Time check at exactly the cutoff
const t2 = checkPrefectDuty("20261002", "前座禮堂", "07:50", 1);
assert.strictEqual(t2.status, "準時");
assert.strictEqual(t2.isDemoMatch, false);
console.log("✅ Test 2 Passed: 07:50 is on-time for 07:45 schedule with 5m grace.");

// 3. Precise Match: Late check
const t3 = checkPrefectDuty("20261002", "前座禮堂", "07:51", 1);
assert.strictEqual(t3.status, "遲到");
assert.strictEqual(t3.delayMinutes, 6); // 7:51 minus 07:45 is 6 minutes
console.log("✅ Test 3 Passed: 07:51 is 6 minutes late for 07:45 schedule.");

// 4. Demo fallback matching (different day)
const t4 = checkPrefectDuty("20261002", "前座禮堂", "07:40", 3); // Swiping on Wednesday (3) instead of Monday (1)
assert.strictEqual(t4.status, "準時");
assert.strictEqual(t4.isDemoMatch, true);
console.log("✅ Test 4 Passed: Demo-match correctly falls back and passes on a different day.");

// 5. No schedule (regular checkin)
const t5 = checkPrefectDuty("20261002", "前座二樓", "12:00", 1);
assert.strictEqual(t5.status, "常規報到");
console.log("✅ Test 5 Passed: Regular check-in when student has no schedule for the selected location.");

console.log("\n🎉 ALL UNIT TESTS PASSED SUCCESSFULLY!");
