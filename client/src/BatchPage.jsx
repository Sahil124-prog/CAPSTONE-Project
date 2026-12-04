import { useState, useRef } from "react";

export default function BatchPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultCsvText, setResultCsvText] = useState("");
  const [previewRows, setPreviewRows] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  const serifStyle = { fontFamily: '"Playfair Display", Georgia, serif' };
  const sansStyle = { fontFamily: '"Inter", system-ui, -apple-system, sans-serif' };

  const parseCsvPreview = (csvText) => {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const parseLine = (line) => {
      const cols = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          cols.push(cur);
          cur = "";
        } else {
          cur += ch;
        }
      }
      cols.push(cur);
      return cols;
    };

    const headers = parseLine(lines[0]);
    return lines.slice(1).map((line) => {
      const vals = parseLine(line);
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = vals[idx] ?? "";
      });
      return obj;
    });
  };

  const handleFileChoose = (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setErrorMsg("Please select a valid .csv file.");
      return;
    }
    setErrorMsg("");
    setSelectedFile(file);
    setResultCsvText("");
    setPreviewRows([]);
    setProgress(0);
  };

  const handleDownloadSample = () => {
    const sample = [
      "namaste_code,namaste_term,tradition",
      "EC-3.27,jwara,Ayurveda",
      "EC-3.1,vata,Ayurveda",
      ",kasa,Ayurveda",
      ",suram,Siddha",
      ",humma,Unani",
    ].join("\n");

    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample_namaste_batch.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUploadAndMap = async () => {
    if (!selectedFile || processing) return;

    setProcessing(true);
    setErrorMsg("");
    setResultCsvText("");
    setPreviewRows([]);
    setProgress(20);

    const ticker = setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + 8 : prev));
    }, 300);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("http://localhost:8000/api/map/batch", {
        method: "POST",
        body: formData,
      });

      clearInterval(ticker);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Batch processing failed (${res.status})`);
      }

      const csvText = await res.text();
      setProgress(100);
      setResultCsvText(csvText);
      setPreviewRows(parseCsvPreview(csvText));
    } catch (err) {
      clearInterval(ticker);
      setProgress(0);
      setErrorMsg(err.message || "Failed to process CSV file.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadResult = () => {
    if (!resultCsvText) return;
    const blob = new Blob([resultCsvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const baseName = selectedFile
      ? selectedFile.name.replace(/\.csv$/i, "")
      : "ayulink";
    a.href = url;
    a.download = `${baseName}_mapped_icd11.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F2EDDF] text-[#1E3A2A] p-4 md:p-8" style={sansStyle}>
      <div className="max-w-5xl mx-auto space-y-6 mt-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[1.5px] text-[#1E3A2A] bg-[#E8E0CC] border border-[#C8B97A] px-3 py-0.5 rounded-[20px] mb-2">
              Hospital &amp; EHR Bulk Interoperability
            </span>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#1E3A2A]" style={serifStyle}>
              Batch Mapping CSV Upload
            </h1>
            <p className="text-[15px] text-[#3D3D3D] mt-1">
              Upload a CSV of NAMASTE codes or clinical terms to bulk-generate WHO ICD-11 TM2 and ICD-10 crosswalks.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadSample}
            className="self-start md:self-auto text-xs font-semibold text-[#1E3A2A] bg-[#FFFFFF] border border-[#C8B97A] hover:bg-[#EEE8D8] px-4 py-2.5 rounded-[4px] transition-colors cursor-pointer"
          >
            ⬇ Download Sample Input CSV
          </button>
        </div>

        {/* Upload Dropzone Card */}
        <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-6 md:p-8 space-y-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              handleFileChoose(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-[8px] p-10 text-center cursor-pointer transition-all ${
              isDragging
                ? "border-[#2D5A3D] bg-[#E8E0CC]/50"
                : "border-[#C8B97A] bg-[#FFFFFF] hover:bg-[#EEE8D8]/40"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => handleFileChoose(e.target.files?.[0])}
            />

            <div className="w-12 h-12 rounded-full bg-[#E8E0CC] border border-[#C8B97A] text-[#1E3A2A] flex items-center justify-center mx-auto mb-3 text-xl font-bold">
              📄
            </div>

            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-base font-bold text-[#1E3A2A]" style={serifStyle}>
                  {selectedFile.name}
                </p>
                <p className="text-xs text-[#6B6B6B] font-medium">
                  {(selectedFile.size / 1024).toFixed(1)} KB • Click to choose a different file
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-base font-bold text-[#1E3A2A]" style={serifStyle}>
                  Drop your NAMASTE CSV file here, or click to browse
                </p>
                <p className="text-xs text-[#6B6B6B] font-medium">
                  Supports up to 250 rows per batch (.csv)
                </p>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          {(processing || progress > 0) && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-[#3D3D3D]">
                  {processing
                    ? "Running semantic vector & Gold Set batch mapping..."
                    : "Batch mapping complete ✓"}
                </span>
                <span className="text-[#2D5A3D]">{progress}%</span>
              </div>
              <div className="w-full h-2.5 bg-[#D4CBAA] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300 bg-[#2D5A3D]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-[#FFFFFF] border border-[#C0392B] text-[#C0392B] text-xs font-semibold px-4 py-3 rounded-[4px]">
              {errorMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={!selectedFile || processing}
              onClick={handleUploadAndMap}
              className="bg-[#1E3A2A] hover:bg-[#2A5040] disabled:opacity-40 text-[#F2EDDF] text-sm font-medium px-6 py-3 rounded-[4px] transition-colors cursor-pointer"
            >
              {processing ? "Processing Batch..." : "Run Batch Mapping →"}
            </button>

            {resultCsvText && (
              <button
                type="button"
                onClick={handleDownloadResult}
                className="inline-flex items-center gap-2 bg-[#2D5A3D] hover:bg-[#1E3A2A] text-[#F2EDDF] text-sm font-semibold px-6 py-3 rounded-[4px] transition-colors cursor-pointer"
              >
                ⬇ Download Mapped CSV ({previewRows.length} rows)
              </button>
            )}
          </div>
        </div>

        {/* Live Preview Table when Batch Completes */}
        {previewRows.length > 0 && (
          <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] overflow-hidden">
            <div className="px-5 py-3.5 bg-[#2D5A3D] text-[#F2EDDF] flex items-center justify-between">
              <h2 className="text-base font-semibold">
                Mapped Output Preview ({previewRows.length} rows)
              </h2>
              <button
                type="button"
                onClick={handleDownloadResult}
                className="text-xs font-medium text-[#F2EDDF] hover:underline cursor-pointer"
              >
                Download CSV File ↓
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#EEE8D8] border-b border-[#C8B97A] text-[11px] font-semibold uppercase tracking-[1.2px] text-[#1E3A2A]">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">NAMASTE Term</th>
                    <th className="py-3 px-4">Tradition</th>
                    <th className="py-3 px-4">ICD-11 TM2</th>
                    <th className="py-3 px-4">ICD-10</th>
                    <th className="py-3 px-4">Confidence</th>
                    <th className="py-3 px-4">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9D0B8]">
                  {previewRows.map((r, idx) => (
                    <tr key={idx} className="bg-[#F7F3E8] hover:bg-[#EEE8D8]/70">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[#3D3D3D]">
                        {r["Input Code"]}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1E3A2A]">
                        {r["NAMASTE Term"]}
                      </td>
                      <td className="py-3 px-4 text-[#3D3D3D]">
                        {r["Tradition"]}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-xs font-semibold text-[#F2EDDF] bg-[#2D5A3D] px-2 py-0.5 rounded-[4px] mr-2">
                          {r["ICD-11 TM2 Code"]}
                        </span>
                        <span className="text-[#2C2C2C] font-medium">
                          {r["TM2 Description"]}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#3D3D3D]">
                        {r["ICD-10 Crosswalk"]}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[#2D5A3D]">
                        {r["Confidence (%)"]}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#5A7A62]">
                        {r["Match Source"]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Expected CSV Format Reference Table */}
        <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-6 space-y-3">
          <h3 className="text-base font-bold text-[#1E3A2A]" style={serifStyle}>
            Expected Input CSV Format
          </h3>
          <p className="text-xs text-[#3D3D3D]">
            Include either <code className="font-mono font-bold bg-[#E8E0CC] px-1 rounded">namaste_code</code>,{" "}
            <code className="font-mono font-bold bg-[#E8E0CC] px-1 rounded">namaste_term</code>, or both (an optional{" "}
            <code className="font-mono font-bold bg-[#E8E0CC] px-1 rounded">tradition</code> column defaults to Ayurveda):
          </p>
          <div className="overflow-x-auto border border-[#C8B97A] rounded-[6px] bg-[#FFFFFF]">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-[#EEE8D8] border-b border-[#C8B97A] text-[#1E3A2A]">
                  <th className="py-2.5 px-4">namaste_code</th>
                  <th className="py-2.5 px-4">namaste_term</th>
                  <th className="py-2.5 px-4">tradition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9D0B8] text-[#3D3D3D]">
                <tr>
                  <td className="py-2 px-4">EC-3.27</td>
                  <td className="py-2 px-4">jwara</td>
                  <td className="py-2 px-4">Ayurveda</td>
                </tr>
                <tr>
                  <td className="py-2 px-4">EC-3.1</td>
                  <td className="py-2 px-4">vata</td>
                  <td className="py-2 px-4">Ayurveda</td>
                </tr>
                <tr>
                  <td className="py-2 px-4"></td>
                  <td className="py-2 px-4">suram</td>
                  <td className="py-2 px-4">Siddha</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
