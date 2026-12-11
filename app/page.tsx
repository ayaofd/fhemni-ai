
"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import jsPDF from "jspdf";
import html2canvas from "html2canvas-pro";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [language, setLanguage] = useState("fr");
  const [consent, setConsent] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const busy = loading || aiLoading;

  // Extraction du document
  const analyzeDocument = async () => {
    if (!file) return;

    setError("");
    setText("");
    setAnalysis("");
    setConsent(false);
    setCopied(false);

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Veuillez sélectionner un fichier PDF.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError("La taille maximale est de 4 Mo.");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/extract", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur d'extraction.");
      }

      setText(data.text);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  };

  // Analyse intelligente
  const generateAnalysis = async () => {
    if (!text || !consent) return;

    setAiLoading(true);
    setError("");
    setAnalysis("");
    setCopied(false);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text,
          language,
          consent,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur d'analyse IA.");
      }

      setAnalysis(data.analysis);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Identification du niveau de risque
  const getRisk = () => {
    const firstLine =
      analysis
        .split("\n")
        .find((line) => line.trim()) || "";

    const value = firstLine
      .toLowerCase()
      .replace(/[*#_]/g, "")
      .trim();

    const match = value.match(
      /^(?:(?:niveau de risque(?: estimé)?|risque(?: estimé)?|(?:estimated )?risk(?: level)?|مستوى الخطر|مستوى المخاطر|درجة الخطورة)\s*[:：-]\s*)?(faible|low|منخفض|ضعيف|modéré|moderate|medium|متوسط|élevé|high|مرتفع|عالي|indéterminé|undetermined|unknown|غير محدد)\s*[.!]?$/
    );

    const level = match?.[1] || "";

    if (["élevé", "high", "مرتفع", "عالي"].includes(level)) {
      return {
        label: "Risque élevé",
        style: "bg-red-50 text-red-700 border-red-200",
        color: "bg-red-500",
        width: "100%",
      };
    }

    if (["modéré", "moderate", "medium", "متوسط"].includes(level)) {
      return {
        label: "Risque modéré",
        style: "bg-amber-50 text-amber-700 border-amber-200",
        color: "bg-amber-500",
        width: "66%",
      };
    }

    if (["faible", "low", "منخفض", "ضعيف"].includes(level)) {
      return {
        label: "Risque faible",
        style: "bg-green-50 text-green-700 border-green-200",
        color: "bg-green-500",
        width: "33%",
      };
    }

    return {
      label: "Risque indéterminé",
      style: "bg-slate-100 text-slate-700 border-slate-200",
      color: "bg-slate-400",
      width: "0%",
    };
  };

  const risk = getRisk();

  // Copier le résultat
  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(analysis);
      setCopied(true);
    } catch {
      setError("Impossible de copier le résultat.");
    }
  };

  // Téléchargement direct du rapport PDF
  const exportPDF = async () => {
    const element = document.getElementById("report");

    if (!element) {
      alert("Aucun rapport à exporter.");
      return;
    }

    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: "#ffffff",
      useCORS: true,
      ignoreElements: (el) =>
        el.classList.contains("no-print"),
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = 190;
    const pageHeight = 277;

    const imgHeight =
      (canvas.height * pageWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 10;

    pdf.addImage(
      imgData,
      "PNG",
      10,
      position,
      pageWidth,
      imgHeight
    );

    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position -= pageHeight;
      pdf.addPage();

      pdf.addImage(
        imgData,
        "PNG",
        10,
        position,
        pageWidth,
        imgHeight
      );

      heightLeft -= pageHeight;
    }

    pdf.save("Rapport_FHEMNI.pdf");
  };

  // Réinitialisation
  const resetDocument = () => {
    setFile(null);
    setText("");
    setAnalysis("");
    setError("");
    setConsent(false);
    setCopied(false);

    const input = document.getElementById(
      "document"
    ) as HTMLInputElement | null;

    if (input) input.value = "";
  };

  return (
    <div className="min-h-screen bg-[#fff7f7] text-slate-900">

      <style>{`
        @media print {
          @page {
            margin: 18mm;
          }

          body {
            background: white !important;
            color: black !important;
          }

          .no-print {
            display: none !important;
          }

          #workspace {
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }

          #report {
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }

          main {
            max-width: none !important;
            padding: 0 !important;
          }

          h1, h2, h3, h4 {
            break-after: avoid;
          }

          * {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>

      {/* Navigation */}
      <nav className="no-print bg-white border-b px-6 md:px-12 py-5 flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="bg-red-700 text-white rounded-xl w-11 h-11 flex items-center justify-center font-bold text-xl">
            F
          </div>

          <div>
            <h1 className="text-xl font-bold text-red-700">
              FHEMNI AI
            </h1>

            <p className="text-xs text-slate-500">
              Ethical AI for everyone
            </p>
          </div>

        </div>

        <div className="flex gap-5 text-sm font-medium">

          <a href="#" className="hover:text-red-600">
            Accueil
          </a>

          <a href="#about" className="hover:text-red-600">
            À propos
          </a>

        </div>

      </nav>

      <main className="max-w-5xl mx-auto px-5 md:px-8 py-14">

        {/* Présentation */}
        <header className="no-print text-center">

          <span className="inline-block bg-red-100 text-red-700 px-4 py-2 rounded-full text-sm font-medium">
            Intelligence artificielle responsable
          </span>

          <h2 className="text-4xl md:text-6xl font-bold mt-7 leading-tight">
            Understand before
            <span className="text-red-600">
              {" "}you agree.
            </span>
          </h2>

          <h3 className="text-2xl mt-5 font-medium">
            Comprenez avant de signer.
          </h3>

          <p className="text-slate-500 mt-5 max-w-2xl mx-auto leading-relaxed">
            Analysez vos contrats, comprenez vos engagements
            et identifiez les clauses potentiellement risquées
            grâce à une intelligence artificielle responsable.
          </p>

          <div className="flex flex-wrap justify-center gap-3 mt-7 text-sm">

            <span className="bg-white border px-4 py-2 rounded-full">
              4 langues
            </span>

            <span className="bg-white border px-4 py-2 rounded-full">
              Consentement
            </span>

            <span className="bg-white border px-4 py-2 rounded-full">
              Analyse PDF
            </span>

          </div>

        </header>

        <section
          id="workspace"
          className="mt-12 bg-white border border-red-100 rounded-3xl p-5 md:p-9 shadow-sm"
        >

          {/* Importation */}
          <div className="no-print text-center border-2 border-dashed border-red-200 rounded-2xl p-7">

            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-800">

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-8 w-8"
                aria-hidden="true"
              >
                <path d="M6 3h8l4 4v14H6z" />
                <path d="M14 3v5h4M9 12h6M9 16h6" />
              </svg>

            </div>

            <h3 className="text-2xl font-bold">
              Importez votre document
            </h3>

            <p className="text-slate-500 mt-2">
              Format PDF (taille maximale : 4 Mo)
            </p>

            <input
              type="file"
              accept=".pdf,application/pdf"
              id="document"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setText("");
                setAnalysis("");
                setError("");
                setConsent(false);
                setCopied(false);
              }}
            />

            <label
              htmlFor="document"
              className={`inline-block mt-6 bg-red-700 text-white px-7 py-3 rounded-xl ${
                busy
                  ? "opacity-50 cursor-not-allowed"
                  : "cursor-pointer hover:bg-red-800"
              }`}
            >
              Choisir un fichier
            </label>

            {file && (
              <div className="mt-5 bg-green-50 text-green-700 p-3 rounded-xl break-all">
                ✓ {file.name}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 mt-5">

              <button
                onClick={analyzeDocument}
                disabled={!file || busy}
                className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl disabled:opacity-40"
              >
                {loading
                  ? "Extraction en cours..."
                  : "Extraire le document"}
              </button>

              {file && (
                <button
                  onClick={resetDocument}
                  disabled={busy}
                  className="border border-slate-300 px-6 py-3 rounded-xl hover:bg-slate-50 disabled:opacity-40"
                >
                  Réinitialiser
                </button>
              )}

            </div>

          </div>

          {/* Erreurs */}
          {error && (
            <div
              role="alert"
              className="no-print mt-5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl"
            >
              {error}
            </div>
          )}

          {/* Texte extrait */}
          {text && (
            <details className="no-print mt-7 bg-slate-50 border rounded-2xl p-5">

              <summary className="font-semibold text-red-700 cursor-pointer">
                ✓ Consulter le texte extrait
              </summary>

              <div
                dir="auto"
                className="mt-4 whitespace-pre-wrap break-words max-h-80 overflow-auto text-sm text-slate-700"
              >
                {text}
              </div>

            </details>
          )}

          {/* Configuration IA */}
          {text && (
            <div className="no-print mt-7 bg-red-50 border border-red-100 rounded-2xl p-6">

              <h3 className="text-2xl font-bold text-red-700">
                Analyse intelligente
              </h3>

              <p className="text-slate-600 mt-2">
                Choisissez la langue de votre rapport.
              </p>

              <label
                htmlFor="language"
                className="block mt-5 font-semibold"
              >
                Langue de l&apos;analyse
              </label>

              <select
                id="language"
                value={language}
                disabled={busy}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setAnalysis("");
                  setCopied(false);
                }}
                className="w-full mt-2 p-3 bg-white border border-red-200 rounded-xl"
              >
                <option value="fr">Français</option>
                <option value="ar">العربية</option>
                <option value="darija">الدارجة المغربية</option>
                <option value="en">English</option>
              </select>

              {/* Consentement */}
              <div className="mt-6 bg-white border rounded-xl p-5">

                <h4 className="font-bold text-red-700">
                  Confidentialité et consentement
                </h4>

                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  Le PDF est transmis au serveur de FHEMNI AI
                  pour extraire son texte. Si vous acceptez
                  l&apos;analyse IA, ce texte sera ensuite transmis
                  à OpenRouter et au fournisseur du modèle.
                  Évitez les documents contenant des données
                  personnelles ou confidentielles.
                </p>

                <label className="flex items-start gap-3 mt-4 cursor-pointer">

                  <input
                    type="checkbox"
                    checked={consent}
                    disabled={busy}
                    onChange={(e) =>
                      setConsent(e.target.checked)
                    }
                    className="w-5 h-5 mt-1 accent-red-600 shrink-0"
                  />

                  <span className="text-sm text-slate-700">
                    J&apos;accepte que le texte extrait de mon document
                    soit transmis à OpenRouter et au fournisseur du modèle IA
                    pour son analyse. Je comprends que des données
                    confidentielles peuvent être transmises à ces services.
                    L&apos;analyse ne remplace pas un avis juridique professionnel.
                  </span>

                </label>

              </div>

              <button
                onClick={generateAnalysis}
                disabled={!consent || busy}
                className="w-full mt-6 bg-red-700 hover:bg-red-800 text-white font-semibold py-4 rounded-xl disabled:opacity-40"
              >
                {aiLoading
                  ? "Analyse intelligente en cours..."
                  : "Générer l'analyse IA"}
              </button>

              {aiLoading && (
                <div className="mt-5 text-center">

                  <div className="w-8 h-8 mx-auto border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />

                  <p className="mt-3 text-sm text-red-600">
                    Veuillez patienter pendant l&apos;analyse.
                  </p>

                </div>
              )}

            </div>
          )}

          {/* Rapport final */}
          {analysis && (
            <article
              id="report"
              className="mt-8 bg-white border border-red-200 rounded-2xl p-5 md:p-8"
            >

              <div className="border-b pb-5">

                <p className="text-red-600 font-bold text-sm">
                  FHEMNI AI
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  Rapport d&apos;analyse
                </h2>

                <p className="text-sm text-slate-500 mt-2 break-all">
                  Document : {file?.name}
                </p>

                <p className="text-sm text-slate-500 mt-1">
                  Date : {new Date().toLocaleDateString("fr-FR")}
                </p>

              </div>

              <div className="no-print mt-5 bg-green-50 text-green-700 p-3 rounded-xl text-sm">
                ✓ Analyse générée avec succès
              </div>

              {/* Niveau de risque */}
              <div className={`mt-6 border rounded-2xl p-5 ${risk.style}`}>

                <p className="text-sm font-medium">
                  Niveau de risque estimé par l&apos;IA
                </p>

                <h3 className="text-2xl font-bold mt-2">
                  {risk.label}
                </h3>

                <div className="mt-4 h-3 bg-white rounded-full overflow-hidden">

                  <div
                    className={`h-full rounded-full ${risk.color}`}
                    style={{ width: risk.width }}
                  />

                </div>

                <div className="flex justify-between text-xs mt-2">
                  <span>Faible</span>
                  <span>Modéré</span>
                  <span>Élevé</span>
                </div>

                <p className="text-xs mt-4">
                  Indicateur qualitatif, non statistique.
                  Il ne garantit pas la sécurité du contrat.
                </p>

              </div>

              {/* Markdown */}
              <div
                dir={
                  language === "ar" || language === "darija"
                    ? "auto"
                    : "ltr"
                }
                className="mt-8 leading-relaxed break-words text-slate-700"
              >

                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  skipHtml
                  components={{
                    h1: ({ children }) => (
                      <h1 className="text-2xl font-bold text-red-700 mt-7 mb-3">
                        {children}
                      </h1>
                    ),

                    h2: ({ children }) => (
                      <h2 className="text-xl font-bold text-red-700 mt-7 mb-3 border-b pb-2">
                        {children}
                      </h2>
                    ),

                    h3: ({ children }) => (
                      <h3 className="text-lg font-bold text-red-700 mt-5 mb-3">
                        {children}
                      </h3>
                    ),

                    p: ({ children }) => (
                      <p className="mb-4 whitespace-pre-wrap">
                        {children}
                      </p>
                    ),

                    ul: ({ children }) => (
                      <ul className="list-disc ps-6 mb-4 space-y-2">
                        {children}
                      </ul>
                    ),

                    ol: ({ children }) => (
                      <ol className="list-decimal ps-6 mb-4 space-y-2">
                        {children}
                      </ol>
                    ),

                    strong: ({ children }) => (
                      <strong className="font-bold text-slate-900">
                        {children}
                      </strong>
                    ),

                    blockquote: ({ children }) => (
                      <blockquote className="border-s-4 border-red-300 bg-red-50 p-4 my-4 rounded">
                        {children}
                      </blockquote>
                    ),

                    table: ({ children }) => (
                      <div className="overflow-x-auto my-4">
                        <table className="w-full border-collapse text-sm">
                          {children}
                        </table>
                      </div>
                    ),

                    th: ({ children }) => (
                      <th className="border bg-red-50 p-3">
                        {children}
                      </th>
                    ),

                    td: ({ children }) => (
                      <td className="border p-3">
                        {children}
                      </td>
                    ),

                    img: () => null,

                    a: ({ children }) => (
                      <span className="underline">
                        {children}
                      </span>
                    ),
                  }}
                >
                  {analysis}
                </ReactMarkdown>

              </div>

              {/* Limites éthiques */}
              <div className="mt-8 bg-amber-50 border border-amber-200 rounded-xl p-5">

                <h4 className="font-bold text-amber-800">
                  Limites de l&apos;intelligence artificielle
                </h4>

                <p className="text-sm text-amber-800 mt-3 leading-relaxed">
                  Cette analyse peut contenir des erreurs ou
                  des omissions. Vérifiez les informations
                  dans le document original. FHEMNI AI ne
                  remplace pas un professionnel du droit.
                  La décision finale vous appartient.
                </p>

              </div>

              {/* Actions */}
              <div className="no-print flex flex-wrap gap-3 mt-7">

                <button
                  onClick={exportPDF}
                  className="bg-red-700 hover:bg-red-800 text-white px-6 py-3 rounded-xl font-medium"
                >
                  Exporter en PDF
                </button>

                <button
                  onClick={copyResult}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl"
                >
                  {copied
                    ? "✓ Résultat copié"
                    : "Copier le résultat"}
                </button>

                <button
                  onClick={resetDocument}
                  disabled={busy}
                  className="border border-slate-300 px-6 py-3 rounded-xl hover:bg-slate-50 disabled:opacity-40"
                >
                  Nouveau document
                </button>

              </div>

            </article>
          )}

        </section>

        {/* Fonctionnalités */}
        <section
          id="about"
          className="no-print grid md:grid-cols-3 gap-6 mt-12"
        >

          {[
            {
              icon: "01",
              title: "Résumé simplifié",
              description:
                "Comprenez les informations essentielles de votre contrat dans un langage accessible.",
            },
            {
              icon: "02",
              title: "Détection des risques",
              description:
                "Identifiez les clauses sensibles, les pénalités et les frais potentiellement cachés.",
            },
            {
              icon: "03",
              title: "IA responsable",
              description:
                "Une approche fondée sur le consentement, la transparence et la liberté de décision.",
            },
          ].map((item) => (

            <div
              key={item.title}
              className="bg-white border border-red-100 p-6 rounded-2xl shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
            >

              <div className="text-sm font-bold text-red-800 bg-red-50 rounded-lg w-10 h-10 flex items-center justify-center">
                {item.icon}
              </div>

              <h3 className="font-bold mt-4 text-lg">
                {item.title}
              </h3>

              <p className="text-slate-500 mt-3 text-sm leading-relaxed">
                {item.description}
              </p>

            </div>

          ))}

        </section>

        <p className="no-print text-center mt-10 text-sm text-slate-500">
          FHEMNI AI — Un outil d&apos;aide à la compréhension,
          et non un service de conseil juridique.
        </p>

      </main>

      {/* Footer */}
      <footer className="no-print bg-slate-900 text-white text-center p-7">

        <p className="font-bold">
          FHEMNI AI
        </p>

        <p className="text-sm text-slate-400 mt-2">
          Understand before you agree.
        </p>

        <p className="text-xs text-slate-400 mt-4">
          © 2026 FHEMNI AI — Ethical AI for everyone.
        </p>

      </footer>

    </div>
  );
}
