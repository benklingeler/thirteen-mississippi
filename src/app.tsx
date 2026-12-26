import { useEffect } from "react";
import { useTexts } from "./i18n/index.ts";
import { HomePage } from "./pages/home.tsx";
import { LearnPage } from "./pages/learn.tsx";
import { Message, TablePage } from "./pages/table.tsx";
import { useRoute } from "./state/router.ts";
import { applyLanguage, applyTheme, preferences } from "./state/store.ts";
import { RulesText } from "./ui/rules-text.tsx";
import { TopBar } from "./ui/top-bar.tsx";

export function App() {
  const t = useTexts();
  const route = useRoute();
  const { theme, language } = preferences.use();
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => applyLanguage(language), [language]);

  switch (route.page) {
    case "home":
      return <HomePage />;
    case "learn":
      return <LearnPage />;
    case "rules":
      return (
        <div className="rules-page">
          <TopBar />
          <main>
            <h1>{t.rules.title}</h1>
            <RulesText />
          </main>
        </div>
      );
    case "table":
      return <TablePage key={route.code} code={route.code} />;
    case "missing":
      return <Message title={t.table.missingTitle}>{t.table.missingText}</Message>;
  }
}
