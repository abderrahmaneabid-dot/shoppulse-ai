import { useEffect, useState, useMemo } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  Users,
  DollarSign,
  Sparkles,
  Activity,
  Send,
  Target,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

export default function App() {
  const [overview, setOverview] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // State dyal Simulateur Client
  const [form, setForm] = useState({
    recency: 10,
    frequency: 12,
    monetary: 5500,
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

  // Groupement dyal les points PCA par Persona
  const groupedCustomers = useMemo(() => {
    if (!overview) return [];
    return overview.segments.map((seg) => ({
      ...seg,
      points: customers.filter((c) => c.Cluster === seg.cluster),
    }));
  }, [overview, customers]);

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

  const applyPreset = (recency, frequency, monetary) => {
    setForm({ recency, frequency, monetary });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <p className="text-lg animate-pulse">Chargement de ShopPulse AI...</p>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="min-h-screen bg-slate-950 text-red-400 flex items-center justify-center p-6 text-center">
        <p>
          Impossible de contacter l&apos;API FastAPI sur http://127.0.0.1:8000.
          Vérifie que uvicorn est lancé.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <Sparkles className="w-6 h-6" />
              </span>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                ShopPulse <span className="text-emerald-400">AI</span>
              </h1>
            </div>
            <p className="text-slate-400 text-sm mt-1">
              Segmentation Client E-Commerce par Analyse RFM, K-Means Clustering
              &amp; Projection PCA
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900 border border-slate-800 text-slate-300 self-start">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Modèle K-Means (K=4) Actif
          </span>
        </header>

        {/* KPIs Globaux */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={<Users className="w-5 h-5 text-blue-400" />}
            label="Clients Analysés"
            value={overview.total_customers.toLocaleString()}
            sub="Dataset UCI Online Retail"
          />
          <KpiCard
            icon={<DollarSign className="w-5 h-5 text-emerald-400" />}
            label="Chiffre d'Affaires Total"
            value={`£${overview.total_revenue.toLocaleString()}`}
            sub="Transactions valides"
          />
          <KpiCard
            icon={<Activity className="w-5 h-5 text-purple-400" />}
            label="Variance PCA (2D)"
            value={`${overview.pca_variance_pct}%`}
            sub="Information conservée en 2D"
          />
          <KpiCard
            icon={<Target className="w-5 h-5 text-amber-400" />}
            label="Segments Identifiés"
            value={`${overview.segments.length} Personas`}
            sub="Optimisé via Elbow & Silhouette"
          />
        </section>

        {/* Graphes : PCA Scatter + Pareto Revenue */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* PCA 2D Scatter Plot */}
          <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">
                Carte des Clusters Clients (PCA 2D)
              </h2>
              <p className="text-xs text-slate-400">
                Projection des dimensions log-normalisées (Recency, Frequency,
                Monetary)
              </p>
            </div>
            <ResponsiveContainer width="100%" height={340}>
              <ScatterChart
                margin={{ top: 10, right: 20, bottom: 10, left: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  dataKey="pca_x"
                  name="PCA 1"
                  stroke="#64748b"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  type="number"
                  dataKey="pca_y"
                  name="PCA 2"
                  stroke="#64748b"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                {groupedCustomers.map((group) => (
                  <Scatter
                    key={group.cluster}
                    name={group.persona}
                    data={group.points}
                    fill={group.color}
                    fillOpacity={0.75}
                  />
                ))}
                {prediction && (
                  <Scatter
                    name={`Client Simulé (${prediction.persona})`}
                    data={[
                      { pca_x: prediction.pca_x, pca_y: prediction.pca_y },
                    ]}
                    fill="#e879f9"
                    shape="star"
                  />
                )}
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* Pareto : % Clients vs % Chiffre d'Affaires */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">
                Impact Pareto par Segment
              </h2>
              <p className="text-xs text-slate-400">
                Part des clients (%) vs Part du revenu généré (%)
              </p>
            </div>
            <ResponsiveContainer width="100%" height={340}>
              <BarChart
                data={overview.segments}
                margin={{ top: 10, right: 10, left: -15, bottom: 25 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="persona"
                  stroke="#64748b"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis stroke="#64748b" tick={{ fontSize: 12 }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }}
                />
                <Bar
                  dataKey="customer_share"
                  name="% Clients"
                  fill="#38bdf8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="revenue_share"
                  name="% Revenu (CA)"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Simulateur Temps Réel */}
        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold">
                Simulateur de Classification Client (Inférence Live)
              </h2>
              <p className="text-xs text-slate-400">
                Entrez les métriques RFM d&apos;un client pour prédire son
                segment et sa position PCA
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset(5, 16, 7500)}
                className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 cursor-pointer"
              >
                Preset VIP
              </button>
              <button
                type="button"
                onClick={() => applyPreset(75, 4, 1800)}
                className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer"
              >
                Preset À Risque
              </button>
              <button
                type="button"
                onClick={() => applyPreset(220, 1, 280)}
                className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 cursor-pointer"
              >
                Preset Perdu
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <form
              onSubmit={handlePredict}
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs text-slate-400 mb-1">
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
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
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={predicting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {predicting ? "Analyse en cours..." : "Classifier ce client"}
                </button>
              </div>
            </form>

            <div className="lg:col-span-5">
              {prediction ? (
                <div
                  className="p-4 rounded-xl border bg-slate-950/80 space-y-2"
                  style={{ borderColor: prediction.color }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-slate-400">
                      Résultat Prédit
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-bold text-slate-950"
                      style={{ backgroundColor: prediction.color }}
                    >
                      {prediction.persona}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200">{prediction.action}</p>
                  <p className="text-xs text-slate-400">
                    Coordonnées PCA : ({prediction.pca_x}, {prediction.pca_y}) —
                    affiché en étoile rose sur le graphe.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-slate-700 text-xs text-slate-400 text-center">
                  Clique sur &laquo; Classifier ce client &raquo; pour voir la
                  prédiction et sa position sur la carte PCA.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Cartes Personas */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {overview.segments.map((seg) => (
            <div
              key={seg.cluster}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-xs text-slate-400">
                    {seg.count} clients ({seg.customer_share}%)
                  </span>
                </div>
                <h3 className="font-bold text-base">{seg.persona}</h3>
                <p className="text-xs text-slate-400 mt-1">{seg.action}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">Recency</p>
                  <p className="text-xs font-semibold">{seg.avg_recency}j</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Freq.</p>
                  <p className="text-xs font-semibold">{seg.avg_frequency}x</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Monetary</p>
                  <p className="text-xs font-semibold">£{seg.avg_monetary}</p>
                </div>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function KpiCard({ icon, label, value, sub }) {
  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{sub}</div>
    </div>
  );
}
