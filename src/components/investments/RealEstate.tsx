import { useMemo, useState } from "react";
import { Bed, Bath, Square, MapPin, Heart, TrendingUp, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { fmtUSD } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import p1 from "@/assets/property-1.jpg";
import p2 from "@/assets/property-2.jpg";
import p3 from "@/assets/property-3.jpg";
import p4 from "@/assets/property-4.jpg";
import p5 from "@/assets/property-5.jpg";
import p6 from "@/assets/property-6.jpg";

type PropertyType = "House" | "Condo" | "Cottage" | "Villa" | "Cabin";

interface Property {
  id: string;
  title: string;
  city: string;
  state: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  type: PropertyType;
  roi: number;
  fundedPct: number;
  image: string;
  tag?: "New" | "Hot" | "Open House" | "Featured";
}

const PROPERTIES: Property[] = [
  { id: "p1", title: "Modern Family Estate", city: "Austin", state: "TX", price: 879000, beds: 5, baths: 4, sqft: 3800, type: "House", roi: 8.4, fundedPct: 64, image: p1, tag: "Featured" },
  { id: "p2", title: "Skyline Glass Loft",   city: "Chicago", state: "IL", price: 645000, beds: 2, baths: 2, sqft: 1450, type: "Condo", roi: 7.1, fundedPct: 82, image: p2, tag: "Hot" },
  { id: "p3", title: "Craftsman Cottage",    city: "Portland", state: "OR", price: 489000, beds: 3, baths: 2, sqft: 1700, type: "Cottage", roi: 6.5, fundedPct: 41, image: p3, tag: "New" },
  { id: "p4", title: "Beachfront Infinity Villa", city: "Malibu", state: "CA", price: 2350000, beds: 6, baths: 5, sqft: 5200, type: "Villa", roi: 9.8, fundedPct: 28, image: p4, tag: "Open House" },
  { id: "p5", title: "Aspen Glass Cabin",    city: "Aspen", state: "CO", price: 1290000, beds: 4, baths: 3, sqft: 2900, type: "Cabin", roi: 8.9, fundedPct: 56, image: p5, tag: "Hot" },
  { id: "p6", title: "Olive Grove Villa",    city: "Santa Barbara", state: "CA", price: 1725000, beds: 5, baths: 4, sqft: 4100, type: "Villa", roi: 7.6, fundedPct: 73, image: p6 },
];

const TYPES: ("All" | PropertyType)[] = ["All", "House", "Condo", "Cottage", "Villa", "Cabin"];

export default function RealEstate() {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"All" | PropertyType>("All");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROPERTIES.filter((p) => {
      const matchesType = type === "All" || p.type === type;
      const matchesQuery = !q ||
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [query, type]);

  const toggleFav = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const invest = (p: Property) => {
    toast({
      title: "Reservation requested",
      description: `We'll reach out about ${p.title} in ${p.city}, ${p.state}.`,
    });
  };

  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-primary font-bold">Real estate</p>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold mt-1">
            Own a slice of premium property
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Fractional real-estate investing — earn rental yield + appreciation. Curated like Zillow, optimized for returns.
          </p>
        </div>
        <Badge variant="secondary" className="rounded-full px-3 py-1.5">
          <TrendingUp className="h-3.5 w-3.5 mr-1.5" /> Avg 7.8% annual ROI
        </Badge>
      </div>

      {/* Search + filter bar */}
      <div className="surface-card p-3 mb-6 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by city, state, or listing"
            className="pl-9 h-11 rounded-xl bg-background border-border"
            aria-label="Search real estate listings"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Filter className="h-4 w-4 text-muted-foreground shrink-0 mr-1" />
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition-colors ${
                type === t
                  ? "bg-foreground text-background"
                  : "bg-accent text-foreground hover:bg-accent/70"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Listings grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p) => (
          <article key={p.id} className="surface-card overflow-hidden hover-lift group">
            <div className="relative aspect-[4/3] overflow-hidden bg-accent">
              <img
                src={p.image}
                alt={`${p.title} in ${p.city}, ${p.state}`}
                width={1024}
                height={704}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {p.tag && (
                <span className={`absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                  p.tag === "Hot" ? "bg-danger text-white" :
                  p.tag === "New" ? "bg-primary text-primary-foreground" :
                  p.tag === "Featured" ? "bg-foreground text-background" :
                  "bg-amber-500 text-white"
                }`}>{p.tag}</span>
              )}
              <button
                onClick={() => toggleFav(p.id)}
                aria-label={favorites.has(p.id) ? "Remove from favorites" : "Save to favorites"}
                aria-pressed={favorites.has(p.id)}
                className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-background/80 backdrop-blur hover:bg-background shadow-soft transition"
              >
                <Heart className={`h-4 w-4 ${favorites.has(p.id) ? "fill-danger text-danger" : "text-foreground"}`} />
              </button>
              <div className="absolute bottom-3 left-3 bg-background/90 backdrop-blur px-2.5 py-1 rounded-lg">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Est. ROI</p>
                <p className="text-sm font-extrabold text-primary num-tabular leading-none">{p.roi}%/yr</p>
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-2xl font-extrabold num-tabular leading-tight">{fmtUSD(p.price)}</p>
                  <h3 className="text-sm font-semibold mt-0.5">{p.title}</h3>
                </div>
                <Badge variant="outline" className="rounded-full text-[10px] uppercase tracking-wider shrink-0">
                  {p.type}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {p.city}, {p.state}
              </p>

              <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Bed className="h-3.5 w-3.5" /> {p.beds} bd</span>
                <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" /> {p.baths} ba</span>
                <span className="inline-flex items-center gap-1"><Square className="h-3.5 w-3.5" /> {p.sqft.toLocaleString()} sqft</span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                  <span>Funded</span>
                  <span className="font-semibold text-foreground num-tabular">{p.fundedPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-accent overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-primary-glow"
                    style={{ width: `${p.fundedPct}%` }}
                  />
                </div>
              </div>

              <Button
                onClick={() => invest(p)}
                className="w-full mt-4 rounded-xl bg-foreground text-background hover:bg-foreground/90"
              >
                Invest from $100
              </Button>
            </div>
          </article>
        ))}
        {filtered.length === 0 && (
          <p className="text-muted-foreground col-span-full text-center py-10">
            No properties match your filters.
          </p>
        )}
      </div>
    </section>
  );
}