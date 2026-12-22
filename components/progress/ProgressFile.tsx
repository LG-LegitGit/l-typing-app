"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useProgressStore } from "@/store/useProgressStore";
import type { Progress } from "@/lib/progress/storage";
import {
  MAX_FILE_BYTES, exportFileName, isEmpty, readFileText, summarize, toFileText,
} from "@/lib/progress/transfer";

const NOT_SAVED = "That didn't work: this browser isn't letting us change saved data. Nothing was changed.";

/** Export, import and reset. The file goes straight to the learner's device. */
export function ProgressFile({ progress }: { progress: Progress }) {
  const { importProgress, reset } = useProgressStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [toImport, setToImport] = useState<Progress | null>(null);
  // The wording is fixed when the dialog opens, so it can't change as it fades out
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<{ kind: "import" | "reset"; text: string }>({ kind: "reset", text: "" });
  const empty = isEmpty(progress);

  const exportFile = () => {
    const now = new Date();
    const url = URL.createObjectURL(new Blob([toFileText(progress, now)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(now);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(`Exported ${summarize(progress)}. Keep the file somewhere safe.`);
  };

  const finishImport = (imported: Progress) => {
    setMessage(importProgress(imported) ? `Imported ${summarize(imported)}.` : NOT_SAVED);
  };

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const text = file.size > MAX_FILE_BYTES ? "" : await file.text().catch(() => "");
    input.value = ""; // so the same file can be chosen again
    const result = readFileText(text);
    if (result.status === "newer") {
      return setMessage("That file is from a newer version of LamediYah. Reload the page, then try again.");
    }
    if (result.status === "unreadable") {
      return setMessage("That file isn't a complete LamediYah progress file. Nothing was changed.");
    }
    if (empty) return finishImport(result.progress);
    setMessage("");
    setToImport(result.progress);
    setAsk({
      kind: "import",
      text: `This browser has ${summarize(progress)}. The file has ${summarize(result.progress)}, and will replace them. To keep what is here, cancel and export it first.`,
    });
    setOpen(true);
  };

  const askReset = () => {
    setMessage("");
    setAsk({
      kind: "reset",
      text: `This removes ${summarize(progress)} from this browser. It can't be undone. To keep a copy, cancel and export it first.`,
    });
    setOpen(true);
  };

  return (
    <section aria-labelledby="file-heading">
      <h2 id="file-heading" className="font-frank text-3xl font-black">Keep your progress</h2>
      <p className="mt-2 leading-relaxed text-white/80">
        Your progress is saved only in this browser. If you clear your browser data or change device, it is
        gone. Export a file now and then, and import it to pick up where you left off.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button size="lg" onClick={exportFile} disabled={empty}>Export</Button>
        <Button size="lg" variant="outline" onClick={() => fileInput.current?.click()}>Import</Button>
        <Button size="lg" variant="outline" onClick={askReset} disabled={empty}>Reset</Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          onChange={chooseFile}
          className="hidden"
          aria-label="Progress file"
        />
      </div>
      <p role="status" className="mt-4 min-h-6 text-amber-100">{message}</p>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {ask.kind === "import" ? "Replace your progress?" : "Reset your progress?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {ask.text}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            {ask.kind === "import" ? (
              <AlertDialogAction onClick={() => toImport && finishImport(toImport)}>Replace</AlertDialogAction>
            ) : (
              <AlertDialogAction
                onClick={() => setMessage(reset() ? "Your progress was reset. A fresh start." : NOT_SAVED)}
              >
                Reset
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
