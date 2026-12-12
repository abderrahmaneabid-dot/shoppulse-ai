import { useEffect, useState, useMemo } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  ArrowUpRight,
  Sparkles,
  SlidersHorizontal,
  Search,
  CheckCircle2,
  Layers,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

// Palette éditoriale contrastée inspirée Google Labs
const BRAND_PALETTE = [
  { bg: "#ECFDF5", border: "#A7F3D0", dot: "#059669", text: "#065F46" }, // Emerald (VIP)
  { bg: "#EFF6FF", border: "#BFDBFE", dot: "#2563EB", text: "#1E40AF" }, // Cobalt (Prometteurs)
  { bg: "#FFFBEB", border: "#FDE68A", dot: "#D97706", text: "#92400E" }, // Amber (À Risque)
  { bg: "#FFF1F2", border: "#FECDD3", dot: "#E11D48", text: "#9F1239" }, // Coral (Perdus)
];

export default function App() {
  const [overview, setOverview] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtre interactif par segment (Pill filter)
  const [selectedCluster, setSelectedCluster] = useState("ALL");
  const [searchId, setSearchId] = useState("");

  // Simulateur Live RFM
  const [form, setForm] = useState({
    recency: 8,
    frequency: 14,
    monetary: 6200,
  });
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/overview`).then((r) => r.json()),
      fetch(`${API_BASE}/customers?limit=1200`).then((r) => r.json()),
    ])
      .then(([ovData, custData]) => {
        setOverview(ovData);
        setCustomers(custData.customers || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur API:", err);
        setLoading(false);
      });
  }, []);

  // Enrichir chaque segment avec la palette éditoriale
  const enrichedSegments = useMemo(() => {
    if (!overview) return [];
    return overview.segments.map((seg, idx) => ({
      ...seg,
      style: BRAND_PALETTE[idx % BRAND_PALETTE.length],
    }));
  }, [overview]);

  // Données filtrées pour le Scatter PCA
  const scatterGroups = useMemo(() => {
    return enrichedSegments
      .filter(
        (seg) => selectedCluster === "ALL" || seg.cluster === selectedCluster,
      )
      .map((seg) => ({
        ...seg,
        points: customers.filter((c) => c.Cluster === seg.cluster),
      }));
  }, [enrichedSegments, customers, selectedCluster]);

  // Liste des clients filtrée pour l'explorateur en bas
  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => selectedCluster === "ALL" || c.Cluster === selectedCluster)
      .filter((c) =>
        searchId.trim() === ""
          ? true
          : String(c.CustomerID).includes(searchId.trim()),
      )
      .slice(0, 8);
  }, [customers, selectedCluster, searchId]);

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredicting(true);
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recency: Number(form.recency),
          frequency: Number(form.frequency),
          monetary: Number(form.monetary),
        }),
      });
      const data = await res.json();
      setPrediction(data);
    } catch (err) {
      console.error(err);
    } finally {
      setPredicting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-600 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-bounce" />
          Chargement de ShopPulse Studio...
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="bg-white border border-zinc-200 rounded-3xl p-8 max-w-md text-center shadow-sm">
          <p className="font-semibold text-zinc-900 mb-2">
            Backend FastAPI non détecté
          </p>
          <p className="text-sm text-zinc-500">
            Lance{" "}
            <code className="bg-zinc-100 px-2 py-0.5 rounded">
              uvicorn backend.main:app --reload
            </code>{" "}
            sur le port 8000 puis actualise la page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900 relative overflow-x-hidden">
      {/* Formes géométriques ambiantes (style Google Labs) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-6%] w-420px h-420px rounded-full bg-emerald-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-460px left-[-8%] w-380px h-380px rounded-full bg-blue-300/25 blur-3xl"
      />

      {/* Navbar Minimaliste */}
      <nav className="sticky top-0 z-30 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-zinc-200/70">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-zinc-900 text-white flex items-center justify-center font-bold text-sm">
              SP
            </div>
            <span className="font-bold tracking-tight text-lg">
              ShopPulse <span className="text-zinc-400 font-medium">Lab</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-6 text-sm text-zinc-500 font-medium">
            <a href="#segments" className="hover:text-zinc-900 transition">
              Segments
            </a>
            <a href="#explorer" className="hover:text-zinc-900 transition">
              Carte PCA
            </a>
            <a href="#simulator" className="hover:text-zinc-900 transition">
              Simulateur
            </a>
          </div>

          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-zinc-200 text-zinc-700 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            K-Means · K=4
          </span>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 pt-12 pb-20 space-y-16 relative z-10">
        {/* Hero Section Éditoriale */}
        <section className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-zinc-200 text-xs font-semibold text-zinc-600 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            Customer Intelligence &amp; RFM Clustering
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 leading-[1.12]">
            Comprenez vos clients,{" "}
            <span className="text-blue-600">segmentez</span> votre croissance.
          </h1>

          <p className="text-base sm:text-lg text-zinc-500 leading-relaxed max-w-2xl">
            Analyse non supervisée sur{" "}
            <strong className="text-zinc-800 font-semibold">
              {overview.total_customers.toLocaleString()} clients uniques
            </strong>{" "}
            (UCI Online Retail) générant{" "}
            <strong className="text-zinc-800 font-semibold">
              £{overview.total_revenue.toLocaleString()}
            </strong>{" "}
            de chiffre d&apos;affaires, projetée en 2D avec{" "}
            <strong className="text-zinc-800 font-semibold">
              {overview.pca_variance_pct}% de variance conservée
            </strong>
            .
          </p>

          {/* Chiffres Clés Épurés (Sans boîtes lourdes) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-4 border-t border-zinc-200/80">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Base Clients
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-zinc-900 mt-1">
                {overview.total_customers.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Revenu Total
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-zinc-900 mt-1">
                £{(overview.total_revenue / 1000000).toFixed(2)}M
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Variance PCA
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-zinc-900 mt-1">
                {overview.pca_variance_pct}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Personas
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-zinc-900 mt-1">
                4 Profils
              </p>
            </div>
          </div>
        </section>

        {/* Section 1 : Cartes Personas (Style Studio Blanc & Crisp) */}
        <section id="segments" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
                Personas Identifiés
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Cliquez sur un segment pour isoler sa distribution sur la carte
                PCA.
              </p>
            </div>

            {/* Pill Filter Bar (Style Google Labs) */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCluster("ALL")}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  selectedCluster === "ALL"
                    ? "bg-zinc-900 text-white shadow-xs"
                    : "bg-white text-zinc-600 border border-zinc-200 hover:border-zinc-300"
                }`}
              >
                Tous ({overview.total_customers})
              </button>
              {enrichedSegments.map((seg) => (
                <button
                  key={seg.cluster}
                  type="button"
                  onClick={() =>
                    setSelectedCluster(
                      selectedCluster === seg.cluster ? "ALL" : seg.cluster,
                    )
                  }
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    selectedCluster === seg.cluster
                      ? "bg-zinc-900 text-white shadow-xs"
                      : "bg-white text-zinc-600 border border-zinc-200 hover:border-zinc-300"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: seg.style.dot }}
                  />
                  {seg.persona.split("/")[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {enrichedSegments.map((seg) => {
              const isSelected = selectedCluster === seg.cluster;
              return (
                <div
                  key={seg.cluster}
                  onClick={() =>
                    setSelectedCluster(isSelected ? "ALL" : seg.cluster)
                  }
                  className={`group bg-white rounded-3xl p-6 border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? "border-zinc-900 ring-2 ring-zinc-900/10 shadow-md -translate-y-0.5"
                      : "border-zinc-200/90 hover:border-zinc-300 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-md"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: seg.style.bg,
                          color: seg.style.text,
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: seg.style.dot }}
                        />
                        {seg.revenue_share}% du CA
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-900 transition" />
                    </div>

                    <h3 className="text-lg font-bold text-zinc-900 tracking-tight">
                      {seg.persona}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                      {seg.action}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-zinc-100">
                    <div className="flex items-baseline justify-between mb-3">
                      <span className="text-2xl font-extrabold text-zinc-900">
                        {seg.count.toLocaleString()}
                      </span>
                      <span className="text-xs font-medium text-zinc-400">
                        clients ({seg.customer_share}%)
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-[#FAF9F6] rounded-2xl p-2.5 text-center">
                      <div>
                        <p className="text-[10px] font-medium text-zinc-400">
                          Recency
                        </p>
                        <p className="text-xs font-bold text-zinc-800">
                          {seg.avg_recency}j
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium text-zinc-400">
                          Fréq.
                        </p>
                        <p className="text-xs font-bold text-zinc-800">
                          {seg.avg_frequency}x
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium text-zinc-400">
                          Panier
                        </p>
                        <p className="text-xs font-bold text-zinc-800">
                          £{Math.round(seg.avg_monetary)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2 : Graphes PCA 2D + Pareto */}
        <section
          id="explorer"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Scatter PCA */}
          <div className="lg:col-span-7 bg-white border border-zinc-200/90 rounded-3xl p-6 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-zinc-900">
                  Projection des Clusters (PCA 2D)
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Espace latent après transformation logarithmique et
                  standardisation
                </p>
              </div>
              <Layers className="w-5 h-5 text-zinc-400" />
            </div>

            <ResponsiveContainer width="100%" height={330}>
              <ScatterChart
                margin={{ top: 10, right: 15, bottom: 10, left: -15 }}
              >
                <CartesianGrid strokeDasharray="4 4" stroke="#F4F4F5" />
                <XAxis
                  type="number"
                  dataKey="pca_x"
                  name="PC1"
                  stroke="#A1A1AA"
                  tick={{ fontSize: 11, fill: "#71717A" }}
                  axisLine={{ stroke: "#E4E4E7" }}
                />
                <YAxis
                  type="number"
                  dataKey="pca_y"
                  name="PC2"
                  stroke="#A1A1AA"
                  tick={{ fontSize: 11, fill: "#71717A" }}
                  axisLine={{ stroke: "#E4E4E7" }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3", stroke: "#D4D4D8" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E4E4E7",
                    borderRadius: "16px",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.08)",
                    fontSize: "12px",
                    color: "#18181B",
                  }}
                />
                {scatterGroups.map((group) => (
                  <Scatter
                    key={group.cluster}
                    name={group.persona}
                    data={group.points}
                    fill={group.style.dot}
                    fillOpacity={0.75}
                  />
                ))}
                {prediction && (
                  <Scatter
                    name="Client Simulé"
                    data={[
                      { pca_x: prediction.pca_x, pca_y: prediction.pca_y },
                    ]}
                    fill="#18181B"
                    shape="star"
                  />
                )}
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Pareto : Clients vs Chiffre d'Affaires */}
          <div className="lg:col-span-5 bg-white border border-zinc-200/90 rounded-3xl p-6 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
            <div className="mb-6">
              <h2 className="text-lg font-bold text-zinc-900">
                Concentration Pareto
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Part des clients (%) vs Part du revenu généré (%)
              </p>
            </div>

            <ResponsiveContainer width="100%" height={330}>
              <BarChart
                data={enrichedSegments.map((s) => ({
                  ...s,
                  shortName: s.persona.split("/")[0].trim(),
                }))}
                margin={{ top: 10, right: 10, left: -20, bottom: 10 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#F4F4F5"
                  vertical={false}
                />
                <XAxis
                  dataKey="shortName"
                  stroke="#A1A1AA"
                  tick={{ fontSize: 11, fill: "#52525B", fontWeight: 600 }}
                  axisLine={{ stroke: "#E4E4E7" }}
                />
                <YAxis
                  stroke="#A1A1AA"
                  tick={{ fontSize: 11, fill: "#71717A" }}
                  unit="%"
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E4E4E7",
                    borderRadius: "16px",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
                />
                <Bar
                  dataKey="customer_share"
                  name="% Clients"
                  fill="#CBD5E1"
                  radius={[8, 8, 0, 0]}
                />
                <Bar
                  dataKey="revenue_share"
                  name="% Chiffre d'Affaires"
                  fill="#2563EB"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Section 3 : Simulateur d'Inférence Temps Réel */}
        <section
          id="simulator"
          className="bg-white border border-zinc-200/90 rounded-3xl p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-zinc-900">
                  Simulateur de Classification Client
                </h2>
                <p className="text-xs text-zinc-500">
                  Testez le pipeline Scikit-Learn en direct via l&apos;endpoint
                  POST /api/predict
                </p>
              </div>
            </div>

            {/* Presets rapides */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-400 mr-1">Exemples :</span>
              <button
                type="button"
                onClick={() =>
                  setForm({ recency: 4, frequency: 18, monetary: 8400 })
                }
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
              >
                Client VIP
              </button>
              <button
                type="button"
                onClick={() =>
                  setForm({ recency: 78, frequency: 4, monetary: 1650 })
                }
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 transition cursor-pointer"
              >
                Client À Risque
              </button>
              <button
                type="button"
                onClick={() =>
                  setForm({ recency: 240, frequency: 1, monetary: 220 })
                }
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                Client Perdu
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-center">
            <form
              onSubmit={handlePredict}
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                  Recency (jours)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.recency}
                  onChange={(e) =>
                    setForm({ ...form, recency: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF9F6] border border-zinc-200 text-sm font-semibold text-zinc-900 focus:outline-none focus:bg-white focus:border-blue-600 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                  Frequency (achats)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.frequency}
                  onChange={(e) =>
                    setForm({ ...form, frequency: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF9F6] border border-zinc-200 text-sm font-semibold text-zinc-900 focus:outline-none focus:bg-white focus:border-blue-600 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1.5">
                  Monetary (£ total)
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={form.monetary}
                  onChange={(e) =>
                    setForm({ ...form, monetary: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF9F6] border border-zinc-200 text-sm font-semibold text-zinc-900 focus:outline-none focus:bg-white focus:border-blue-600 transition"
                />
              </div>

              <div className="sm:col-span-3 pt-1">
                <button
                  type="submit"
                  disabled={predicting}
                  className="px-6 py-3 rounded-full bg-zinc-900 hover:bg-blue-600 text-white font-semibold text-sm transition-colors cursor-pointer shadow-xs"
                >
                  {predicting ? "Calcul en cours..." : "Prédire le segment"}
                </button>
              </div>
            </form>

            <div className="lg:col-span-5">
              {prediction ? (
                <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-zinc-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      Segment Prédit
                    </span>
                    <span className="text-xs font-mono text-zinc-400">
                      PCA ({prediction.pca_x}, {prediction.pca_y})
                    </span>
                  </div>
                  <p className="text-xl font-extrabold text-zinc-900">
                    {prediction.persona}
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    {prediction.action}
                  </p>
                </div>
              ) : (
                <div className="p-6 rounded-2xl border border-dashed border-zinc-200 text-center text-xs text-zinc-400">
                  Ajustez les valeurs RFM puis cliquez sur &laquo; Prédire le
                  segment &raquo; pour voir le résultat et l&apos;étoile noire
                  sur la carte PCA.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 4 : Explorateur Échantillon Clients */}
        <section className="bg-white border border-zinc-200/90 rounded-3xl p-6 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-zinc-900">
                Explorateur Clients
              </h2>
              <p className="text-xs text-zinc-500">
                Recherche par CustomerID dans l&apos;échantillon segmenté
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher ID (ex: 12347)..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-full bg-[#FAF9F6] border border-zinc-200 text-xs font-medium focus:outline-none focus:bg-white focus:border-zinc-900 transition"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-3">Customer ID</th>
                  <th className="py-3 px-3">Persona</th>
                  <th className="py-3 px-3">Recency</th>
                  <th className="py-3 px-3">Frequency</th>
                  <th className="py-3 px-3">Monetary</th>
                  <th className="py-3 px-3 text-right">PCA (X, Y)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs">
                {filteredCustomers.map((c) => (
                  <tr
                    key={c.CustomerID}
                    className="hover:bg-[#FAF9F6] transition"
                  >
                    <td className="py-3 px-3 font-bold text-zinc-900">
                      #{c.CustomerID}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-1 rounded-full font-semibold bg-zinc-100 text-zinc-700">
                        {c.Persona}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-zinc-600">
                      {c.Recency} jours
                    </td>
                    <td className="py-3 px-3 text-zinc-600">
                      {c.Frequency} cmd
                    </td>
                    <td className="py-3 px-3 font-semibold text-zinc-900">
                      £{Number(c.Monetary).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-zinc-400">
                      {c.pca_x.toFixed(2)}, {c.pca_y.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Footer Signature (Style Google Labs) */}
        <footer className="pt-10 border-t border-zinc-200/80 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-400">
            <span>Abderrahmane Abid · Master 2 IDLD (UM5 Rabat)</span>
            <span>
              Dataset : UCI Online Retail (ID 352) · FastAPI + Scikit-Learn +
              React
            </span>
          </div>
          <div className="text-5xl sm:text-7xl md:text-8xl font-extrabold tracking-tighter text-zinc-900/90 select-none leading-none">
            ShopPulse AI
          </div>
        </footer>
      </main>
    </div>
  );
}
