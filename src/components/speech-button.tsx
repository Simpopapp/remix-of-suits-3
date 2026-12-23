import { Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SpeechButton({
  text,
  label = "Ouvir em inglês",
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  function speak() {
    if (!("speechSynthesis" in window)) {
      toast.error("A pronúncia não está disponível neste navegador.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const voice =
      voices.find((candidate) => candidate.lang === "en-US") ??
      voices.find((candidate) => candidate.lang.startsWith("en"));
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={speak}
      className={cn(
        "gap-2 text-muted-foreground hover:bg-accent/40 hover:text-foreground",
        className,
      )}
      aria-label={`${label}: ${text}`}
    >
      <Volume2 className="size-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
