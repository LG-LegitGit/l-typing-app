"use client";

import { useTypingStore } from "@/store/useTypingStore";
import { cn } from "@/lib/utils";

// Define the IDs as constants to keep Typescript happy
type CategoryId = 'letters' | 'roots' | 'verses' | 'prayers';
type DifficultyId = 'beginner' | 'intermediate' | 'advanced';

export function LessonSelector() {
  const { category, setCategory, difficulty, setDifficulty } = useTypingStore();

  const categories: { id: CategoryId; heb: string; en: string; hint: string }[] = [
    { id: 'letters', heb: "אותיות", en: "Letters", hint: "Master the Home Row (A,S,D,F...)" },
    { id: 'roots', heb: "שורשים", en: "Roots", hint: "The 3-letter DNA of the language" },
    { id: 'verses', heb: "פסוקים", en: "Verses", hint: "Sacred wisdom from the Tanakh" },
    { id: 'prayers', heb: "תפילות", en: "Prayers", hint: "Blessings & Liturgy" },
  ];

  const difficulties: { id: DifficultyId; heb: string; en: string }[] = [
    { id: 'beginner', heb: "מתחיל", en: "Beginner" },
    { id: 'intermediate', heb: "בינוני", en: "Intermediate" },
    { id: 'advanced', heb: "מתקדם", en: "Advanced" },
  ];

  // 🧘 Logic Handlers (Now correctly used in the JSX below)
  const handleCategoryChange = (id: CategoryId) => {
    setCategory(id);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handleDifficultyClick = (id: DifficultyId) => {
    setDifficulty(id);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const choice = "flex items-baseline justify-between gap-3 rounded-2xl border-2 px-4 transition-colors";
  const chosen = "border-primary/50 bg-primary/15";
  const other = "border-transparent bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/15";

  return (
    <div className="w-full space-y-2">
      
      {/* 🏺 THE PATHWAY GRID */}
      <div role="group" aria-label="Kind of lesson" className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            title={cat.hint}
            aria-pressed={category === cat.id}
            onClick={() => handleCategoryChange(cat.id)}
            className={cn(choice, "py-2.5", category === cat.id ? chosen : other)}
          >
            <span className="text-xs font-bold text-white/70">{cat.en}</span>
            <span lang="he" className={cn("text-xl font-black", category === cat.id ? "text-primary" : "text-white/85")}>
              {cat.heb}
            </span>
          </button>
        ))}
      </div>

      {/* 🎯 THE DIFFICULTY SELECTOR */}
      <div role="group" aria-label="Level" className="grid grid-cols-3 gap-2">
        {difficulties.map((diff) => (
          <button
            key={diff.id}
            type="button"
            aria-pressed={difficulty === diff.id}
            onClick={() => handleDifficultyClick(diff.id)}
            className={cn(choice, "flex-wrap gap-y-0 py-2", difficulty === diff.id ? chosen : other)}
          >
            <span className={cn("text-xs font-bold", difficulty === diff.id ? "text-primary" : "text-white/70")}>
              {diff.en}
            </span>
            <span lang="he" className="text-sm font-bold text-white/85">{diff.heb}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
