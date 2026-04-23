import { useEffect, useState } from "react";
import AppShell from "@/components/bloom/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Clock } from "lucide-react";

interface Article { id: string; title: string; excerpt: string | null; category: string | null; read_time: number | null; cover_emoji: string | null; }

const Learn = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  useEffect(() => { supabase.from("learning_articles").select("*").eq("is_published", true).then(({ data }) => setArticles((data as Article[]) || [])); }, []);
  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">Learn</p>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold mt-1">Become a smarter investor</h1>
        <p className="text-sm text-muted-foreground mt-1">Curated articles to grow your money mindset.</p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {articles.map(a => (
          <article key={a.id} className="surface-card p-6 hover-lift cursor-pointer">
            <div className="text-5xl mb-3">{a.cover_emoji || "📚"}</div>
            <span className="pill pill-info mb-2 capitalize">{a.category}</span>
            <h3 className="font-bold text-lg mt-2 leading-tight">{a.title}</h3>
            <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{a.excerpt}</p>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3 w-3" /> {a.read_time} min read</div>
          </article>
        ))}
      </div>
    </AppShell>
  );
};
export default Learn;
