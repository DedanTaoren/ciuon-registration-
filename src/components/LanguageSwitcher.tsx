import { useLanguage } from "@/lib/language-context";
import { Button } from "./ui/button";
import { Globe } from "lucide-react";

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-1 rounded-md border border-border bg-background p-1">
      <Button
        size="sm"
        variant={language === "en" ? "default" : "ghost"}
        onClick={() => setLanguage("en")}
        className="h-7 px-2 text-xs"
        title="Switch to English"
      >
        EN
      </Button>
      <Button
        size="sm"
        variant={language === "zh" ? "default" : "ghost"}
        onClick={() => setLanguage("zh")}
        className="h-7 px-2 text-xs"
        title="切换到中文"
      >
        中文
      </Button>
    </div>
  );
}
