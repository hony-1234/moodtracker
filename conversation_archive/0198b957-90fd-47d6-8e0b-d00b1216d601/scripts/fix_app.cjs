const fs = require('fs');
const path = require('path');

const appPath = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\src\\App.tsx';
let content = fs.readFileSync(appPath, 'utf8');

const targetAnchor = `      if (todayReportsByClass[cls] !== undefined) {
        todayReportsByClass[cls].push(r);
      }
    });
                rememberMe={rememberMe}
                setRememberMe={setRememberMe}
                loading={loading}
                handleTeacherLoginSubmit={handleTeacherLoginSubmit}`;

const replacement = `      if (todayReportsByClass[cls] !== undefined) {
        todayReportsByClass[cls].push(r);
      }
    });

    const uncompleted = rClasses.filter(c => todayReportsByClass[c].length === 0);

    const summaryTableData = rClasses.map(cls => {
      const clsReports = todayReportsByClass[cls] || [];
      const validScores = clsReports.map((r: any) => {
        const val = r.moodScore || r.心情指數;
        return val === 'N/A' ? null : parseInt(val);
      }).filter((v): v is number => v !== null && !isNaN(v));
      const count = clsReports.length;

      const enteredStudentNumbers = new Set(clsReports.map((r: any) => parseInt(r.studentNumber || r.學號 || "0")));
      const missingStudents = Array.from({ length: 30 }, (_, i) => i + 1).filter(num => !enteredStudentNumbers.has(num));

      let avg = 0;
      if (validScores.length > 0) {
        const sum = validScores.reduce((acc, score) => acc + score, 0);
        avg = parseFloat((sum / validScores.length).toFixed(1));
      }
      return {
        cls,
        count,
        avg: validScores.length > 0 ? avg : null,
        missing: missingStudents
      };
    });

    return {
      todayStr: tStr,
      todayReportsByClassSummary: summaryTableData,
      uncompletedList: uncompleted
    };
  }, [reports]);

  return (
    <div className="min-h-screen bg-transparent text-[#1E293B] font-sans">
      {/* GLOBAL PERSISTENT BACKGROUND MUSIC (LOOPS SEAMLESSLY DURING PAGE TRANSITIONS) */}
      <BackgroundMusic />

      {/* GLOBAL SCENE TRANSITION OVERLAY (STUDENT/TEACHER WALKING LOADING BAR) */}
      <WalkingSceneTransitionOverlay
        isVisible={sceneTransition.active}
        message={sceneTransition.message}
        onComplete={() => setSceneTransition(prev => ({ ...prev, active: false }))}
      />

      {/* GLOBAL MASCOT WATERMARK BACKGROUND */}
      <MascotWatermarkBackground />

      {/* GLOBAL NAVBAR HEADER (Hidden on cartoon Landing & Student Login pages) */}
      {viewState !== 'LANDING' && viewState !== 'STUDENT_LOGIN' && (
        <Header
          viewState={viewState}
          selectedClass={selectedClass}
          activeStudentNumber={activeStudentNumber}
          setGuideModalVisible={setGuideModalVisible}
          handleLogout={handleLogout}
        />
      )}

      {/* ROUTER AND SWITCHER */}
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <React.Suspense fallback={<WalkingSceneTransitionOverlay isVisible={true} message="校園漫步載入中，即將呈現..." />}>
          <AnimatePresence mode="wait">
            {viewState === 'LANDING' && (
              <Landing
                setViewState={setViewState}
                setPrivacyModalVisible={setPrivacyModalVisible}
              />
            )}

            {viewState === 'STUDENT_LOGIN' && (
              <StudentLogin
                ALL_CLASSES={ALL_CLASSES}
                selectedClass={selectedClass}
                setSelectedClass={setSelectedClass}
                studentNoInput={studentNoInput}
                setStudentNoInput={setStudentNoInput}
                loginPassword={loginPassword}
                setLoginPassword={setLoginPassword}
                rememberMe={rememberMe}
                setRememberMe={setRememberMe}
                loading={loading}
                handleStudentLoginSubmit={handleStudentLoginSubmit}
                setViewState={setViewState}
              />
            )}

            {viewState === 'TEACHER_LOGIN' && (
              <TeacherLogin
                selectedClass={selectedClass}
                setSelectedClass={setSelectedClass}
                loginPassword={loginPassword}
                setLoginPassword={setLoginPassword}
                rememberMe={rememberMe}
                setRememberMe={setRememberMe}
                loading={loading}
                handleTeacherLoginSubmit={handleTeacherLoginSubmit}`;

// Normalize CRLF to LF for reliable matching
const normalizedContent = content.replace(/\r\n/g, '\n');
const normalizedTarget = targetAnchor.replace(/\r\n/g, '\n');
const normalizedReplacement = replacement.replace(/\r\n/g, '\n');

if (!normalizedContent.includes(normalizedTarget)) {
  console.error("Target anchor not found!");
  process.exit(1);
}

const updatedContent = normalizedContent.replace(normalizedTarget, normalizedReplacement);
fs.writeFileSync(appPath, updatedContent, 'utf8');
console.log("App.tsx fixed successfully!");
