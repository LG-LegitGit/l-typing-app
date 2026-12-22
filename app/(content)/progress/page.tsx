import type { Metadata } from "next";
import { LetterProgress } from "@/components/progress/LetterProgress";

export const metadata: Metadata = {
  title: "Your Progress",
  description: "See which Hebrew letters you have mastered and which to practice next.",
  alternates: { canonical: "/progress" },
  robots: { index: false }, // personal to each browser, nothing here to search for
};

export default function ProgressPage() {
  return (
    <>
      <div className="prose-temple">
        <h1>Your Progress</h1>
        <p className="lead">Every letter you type in a lesson counts here. Take your time.</p>
      </div>
      <LetterProgress />
    </>
  );
}
