import React, { useCallback, useEffect, useState } from 'react';
import { chaptersById } from './data/loadData';
import { loadPersistedState, savePersistedState } from './utils/storage';
import { playCompletionChime } from './utils/sound';
import { useTheme } from './hooks/useTheme';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ChapterView from './components/ChapterView';
import ExamSettingsModal from './components/ExamSettingsModal';
import Footer from './components/Footer';

export default function App() {
  const [store, setStore] = useState(() => loadPersistedState());
  const [activeChapterId, setActiveChapterId] = useState(null);
  const [activeTab, setActiveTab] = useState('notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  // Persist every state change to localStorage
  useEffect(() => {
    savePersistedState(store);
  }, [store]);

  // Pomodoro tick interval
  useEffect(() => {
    if (!store.pomodoro.isRunning) return undefined;

    const timer = window.setInterval(() => {
      setStore((prev) => {
        const p = prev.pomodoro;
        if (!p.isRunning) return prev;

        if (p.secondsLeft <= 1) {
          playCompletionChime();
          const finishedFocus = p.mode === 'focus';
          const nextMode = finishedFocus ? 'break' : 'focus';
          const nextMinutes = nextMode === 'focus' ? p.focusMinutes : p.breakMinutes;

          return {
            ...prev,
            pomodoro: {
              ...p,
              mode: nextMode,
              secondsLeft: nextMinutes * 60,
              isRunning: false,
              lastTickAt: null,
              sessionsCompleted: finishedFocus
                ? (p.sessionsCompleted || 0) + 1
                : p.sessionsCompleted || 0,
            },
          };
        }

        return {
          ...prev,
          pomodoro: {
            ...p,
            secondsLeft: p.secondsLeft - 1,
            lastTickAt: Date.now(),
          },
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [store.pomodoro.isRunning]);

  const handlePomodoroToggle = useCallback(() => {
    setStore((prev) => {
      const nextRunning = !prev.pomodoro.isRunning;
      return {
        ...prev,
        pomodoro: {
          ...prev.pomodoro,
          isRunning: nextRunning,
          lastTickAt: nextRunning ? Date.now() : null,
        },
      };
    });
  }, []);

  const handlePomodoroReset = useCallback(() => {
    setStore((prev) => {
      const p = prev.pomodoro;
      const mins = p.mode === 'focus' ? p.focusMinutes : p.breakMinutes;
      return {
        ...prev,
        pomodoro: {
          ...p,
          secondsLeft: mins * 60,
          isRunning: false,
          lastTickAt: null,
        },
      };
    });
  }, []);

  const handlePomodoroSwitchMode = useCallback((nextMode) => {
    setStore((prev) => {
      const p = prev.pomodoro;
      const mins = nextMode === 'focus' ? p.focusMinutes : p.breakMinutes;
      return {
        ...prev,
        pomodoro: {
          ...p,
          mode: nextMode,
          secondsLeft: mins * 60,
          isRunning: false,
          lastTickAt: null,
        },
      };
    });
  }, []);

  const handlePomodoroUpdateDurations = useCallback((focusMinutes, breakMinutes) => {
    setStore((prev) => {
      const p = prev.pomodoro;
      const mins = p.mode === 'focus' ? focusMinutes : breakMinutes;
      return {
        ...prev,
        pomodoro: {
          ...p,
          focusMinutes,
          breakMinutes,
          secondsLeft: mins * 60,
          isRunning: false,
          lastTickAt: null,
        },
      };
    });
  }, []);

  const handleSelectChapter = useCallback((chapterId, tab = 'notes') => {
    if (!chaptersById[chapterId]) return;
    setActiveChapterId(chapterId);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleComplete = useCallback((chapterId) => {
    setStore((prev) => ({
      ...prev,
      completedChapters: {
        ...prev.completedChapters,
        [chapterId]: !prev.completedChapters[chapterId],
      },
    }));
  }, []);

  const handleSelectQuizAnswer = useCallback((chapter, question, selectedIndex) => {
    setStore((prev) => {
      const existing = prev.quizResults[chapter.id] || { answers: {} };
      const nextAnswers = {
        ...existing.answers,
        [question.id]: selectedIndex,
      };

      const total = (chapter.quiz || []).length;
      const score = (chapter.quiz || []).filter(
        (q) => nextAnswers[q.id] === q.correctIndex
      ).length;
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

      // Save wrong answer to Mistake Vault (deduplicated by chapterId + questionId)
      const isWrong = selectedIndex !== question.correctIndex;
      const mistakeId = `${chapter.id}::${question.id}`;
      let nextMistakes = prev.mistakes;

      if (isWrong) {
        const entry = {
          id: mistakeId,
          chapterId: chapter.id,
          courseId: chapter.courseId,
          questionId: question.id,
          question: question.question,
          options: question.options,
          correctIndex: question.correctIndex,
          selectedIndex,
          explanation: question.explanation,
          addedAt: new Date().toISOString(),
        };
        const withoutExisting = prev.mistakes.filter((m) => m.id !== mistakeId);
        nextMistakes = [entry, ...withoutExisting];
      }

      return {
        ...prev,
        quizResults: {
          ...prev.quizResults,
          [chapter.id]: {
            score,
            total,
            percentage,
            answers: nextAnswers,
            updatedAt: new Date().toISOString(),
          },
        },
        mistakes: nextMistakes,
      };
    });
  }, []);

  const handleResetQuiz = useCallback((chapterId) => {
    setStore((prev) => {
      const nextQuizResults = { ...prev.quizResults };
      delete nextQuizResults[chapterId];
      return {
        ...prev,
        quizResults: nextQuizResults,
      };
    });
  }, []);

  const handleToggleChecklistItem = useCallback((chapterId, itemId) => {
    setStore((prev) => {
      const currentChapterList = prev.checklists[chapterId] || {};
      return {
        ...prev,
        checklists: {
          ...prev.checklists,
          [chapterId]: {
            ...currentChapterList,
            [itemId]: !currentChapterList[itemId],
          },
        },
      };
    });
  }, []);

  const handleSetAllChecklistItems = useCallback((chapterId, items, checked) => {
    setStore((prev) => {
      const nextMap = {};
      for (const item of items) {
        nextMap[item.id] = checked;
      }
      return {
        ...prev,
        checklists: {
          ...prev.checklists,
          [chapterId]: nextMap,
        },
      };
    });
  }, []);

  const handleClearMistake = useCallback((mistakeId) => {
    setStore((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
    }));
  }, []);

  const handleClearAllMistakes = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      mistakes: [],
    }));
  }, []);

  const handleSaveExamSettings = useCallback((nextExamSettings) => {
    setStore((prev) => ({
      ...prev,
      examSettings: nextExamSettings,
    }));
  }, []);

  const activeChapter = activeChapterId ? chaptersById[activeChapterId] : null;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F4F6FA] text-slate-900 dark:bg-[#090a0d] dark:text-zinc-100">
      <TopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNavigateDashboard={() => setActiveChapterId(null)}
        onSelectChapter={handleSelectChapter}
        onToggleSidebar={() => setMobileSidebarOpen((prev) => !prev)}
        showSidebarToggle={Boolean(activeChapter)}
        pomodoro={store.pomodoro}
        onPomodoroToggle={handlePomodoroToggle}
        onPomodoroReset={handlePomodoroReset}
        onPomodoroSwitchMode={handlePomodoroSwitchMode}
        onPomodoroUpdateDurations={handlePomodoroUpdateDurations}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {activeChapter ? (
        <div className="mx-auto flex w-full max-w-[1440px] flex-1">
          <Sidebar
            activeChapterId={activeChapter.id}
            completedChapters={store.completedChapters}
            quizResults={store.quizResults}
            searchQuery={searchQuery}
            onSelectDashboard={() => setActiveChapterId(null)}
            onSelectChapter={handleSelectChapter}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
          <main className="min-w-0 flex-1">
            <ChapterView
              chapter={activeChapter}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              isCompleted={!!store.completedChapters[activeChapter.id]}
              onToggleComplete={handleToggleComplete}
              quizResult={store.quizResults[activeChapter.id]}
              onSelectQuizAnswer={handleSelectQuizAnswer}
              onResetQuiz={handleResetQuiz}
              chapterChecklist={store.checklists[activeChapter.id] || {}}
              onToggleChecklistItem={handleToggleChecklistItem}
              onSetAllChecklistItems={handleSetAllChecklistItems}
              onNavigateDashboard={() => setActiveChapterId(null)}
              onSelectChapter={handleSelectChapter}
            />
          </main>
        </div>
      ) : (
        <main className="w-full min-w-0 flex-1">
          <Dashboard
            completedChapters={store.completedChapters}
            quizResults={store.quizResults}
            mistakes={store.mistakes}
            examSettings={store.examSettings}
            pomodoroSessions={store.pomodoro.sessionsCompleted || 0}
            searchQuery={searchQuery}
            onSelectChapter={handleSelectChapter}
            onOpenExamSettings={() => setExamModalOpen(true)}
            onClearMistake={handleClearMistake}
            onClearAllMistakes={handleClearAllMistakes}
          />
        </main>
      )}

      <Footer />

      {examModalOpen && (
        <ExamSettingsModal
          examSettings={store.examSettings}
          onSave={handleSaveExamSettings}
          onClose={() => setExamModalOpen(false)}
        />
      )}
    </div>
  );
}
