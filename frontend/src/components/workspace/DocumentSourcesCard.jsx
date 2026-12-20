import { FileText } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card } from "../common/Card";

export function DocumentSourcesCard({ sources, delay = 0 }) {
  const { t } = useTranslation();
  if (!sources?.length) return null;
  return (
    <Card delay={delay}>
      <p className="text-xs font-medium tracking-wide uppercase text-ink-muted mb-3">
        {t("documents.sources", "Sources from your documents")}
      </p>
      <div className="space-y-3">
        {sources.map((s, i) => (
          <div key={i} className="border border-border rounded-xl p-3 bg-bg-secondary">
            <div className="flex items-center gap-2 text-xs text-ink-muted mb-1.5">
              <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="font-medium text-ink">{s.filename}</span>
              <span>· p.{s.page}</span>
              <span className="ml-auto">{Math.round(s.similarity * 100)}% match</span>
            </div>
            <p className="text-[13px] leading-relaxed text-ink whitespace-pre-wrap">
              {s.snippet}{s.snippet.length >= 300 ? "…" : ""}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
