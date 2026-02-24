import { useState } from "react";
import axios from "axios";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

function App() {
  const [url, setUrl] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!url.trim()) return;

    setLoading(true);
    try {
      const response = await axios.post("http://127.0.0.1:8000/analyze", {
        url: url,
      });
      setData(response.data);
    } catch (error) {
      alert("Error analyzing video");
    }
    setLoading(false);
  };

  const COLORS = ["#22c55e", "#ef4444", "#facc15"];

  const chartData =
    data &&
    Object.entries(data.sentiment_counts).map(([key, value]) => ({
      name: key,
      value: value,
    }));

  /* ================= INSIGHT ================= */

  let insight = "";
  let profile = "";
  let profileColor = "";

  if (data) {
    const total =
      data.sentiment_counts.positive +
      data.sentiment_counts.negative +
      data.sentiment_counts.neutral;

    const P = (data.sentiment_counts.positive / total) * 100;
    const N = (data.sentiment_counts.negative / total) * 100;
    const U = 100 - P - N;

    const intensity = P + N;
    const difference = Math.abs(P - N);

    const positivePercent = P.toFixed(1);
    const negativePercent = N.toFixed(1);

    if (P > N) {
      insight = `This video has a predominantly positive audience reaction (${positivePercent}% positive comments).`;
    } else if (N > P) {
      insight = `This video has a predominantly negative audience reaction (${negativePercent}% negative comments).`;
    } else {
      insight =
        "Audience reaction is mixed with balanced positive and negative responses.";
    }

    /* ================= PROFILE CLASSIFICATION ================= */

    if (N > 35) {
      profile = "⚠️ Risky / Negative Dominant";
      profileColor = "#ef4444";
    } else if (P > 70) {
      profile = "🚀 Viral Positive";
      profileColor = "#22c55e";
    } else if (intensity > 60 && difference < 15) {
      profile = "🔥 Polarizing";
      profileColor = "#f97316";
    } else if (intensity < 40) {
      profile = "📉 Low Engagement";
      profileColor = "#94a3b8";
    } else {
      profile = "🟢 Brand Safe";
      profileColor = "#22c55e";
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        background: "linear-gradient(135deg,#0f172a,#1e3a8a)",
        color: "white",
        display: "flex",
        justifyContent: "center",
        padding: "60px 20px",
        boxSizing: "border-box",
        fontFamily: "Segoe UI, sans-serif",
      }}
    >
      <div style={{ width: "100%", maxWidth: "1100px" }}>
        <h1
          style={{
            fontSize: "44px",
            fontWeight: "700",
            marginBottom: "45px",
          }}
        >
          YouTube Public Pulse Analyzer
        </h1>

        {/* SEARCH */}
        <div style={{ display: "flex", gap: "15px", marginBottom: "40px" }}>
          <input
            type="text"
            placeholder="Paste YouTube Video URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            style={{
              flex: 1,
              padding: "15px",
              borderRadius: "10px",
              border: "none",
              fontSize: "16px",
            }}
          />

          <button
            onClick={handleAnalyze}
            disabled={loading}
            style={{
              padding: "15px 28px",
              borderRadius: "10px",
              border: "none",
              background: loading ? "#1e40af" : "#2563eb",
              color: "white",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>

        {data && (
          <>
            {/* METADATA */}
            <div
              style={{
                display: "flex",
                gap: "25px",
                background: "rgba(255,255,255,0.05)",
                padding: "25px",
                borderRadius: "14px",
                marginBottom: "40px",
                alignItems: "center",
              }}
            >
              <img
                src={data.video.thumbnail}
                alt="thumbnail"
                style={{ width: "220px", borderRadius: "12px" }}
              />

              <div>
                <h2 style={{ marginBottom: "10px" }}>
                  {data.video.title}
                </h2>
                <p>Channel: {data.video.channel}</p>
                <p>
                  Views: {Number(data.video.views).toLocaleString()}
                </p>
                <p>
                  Published:{" "}
                  {new Date(
                    data.video.published_at
                  ).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* INSIGHT */}
            <div
              style={{
                background: "rgba(34,197,94,0.1)",
                padding: "20px",
                borderRadius: "12px",
                marginBottom: "30px",
              }}
            >
              <strong>Insight:</strong> {insight}
            </div>

            {/* PROFILE */}
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                padding: "20px",
                borderRadius: "12px",
                marginBottom: "40px",
                fontSize: "18px",
                fontWeight: "600",
                color: profileColor,
              }}
            >
              Video Profile: {profile}
            </div>

            {/* PIE CHART */}
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                padding: "30px",
                borderRadius: "14px",
                marginBottom: "50px",
              }}
            >
              <h2>Sentiment Distribution</h2>

              <div style={{ display: "flex", justifyContent: "center" }}>
                <PieChart width={420} height={320}>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={110}
                    label
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </div>
            </div>

            {/* BAR CHART */}
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                padding: "30px",
                borderRadius: "14px",
                marginBottom: "50px",
              }}
            >
              <h2>Sentiment Comparison</h2>

              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                  />
                  <XAxis dataKey="name" stroke="#ffffff" />
                  <YAxis stroke="#ffffff" />
                  <Tooltip />
                  <Bar dataKey="value">
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* KEYWORDS */}
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                padding: "30px",
                borderRadius: "14px",
                marginBottom: "50px",
              }}
            >
              <h2>Top Keywords</h2>
              <div>
                {data.keywords.map((word, index) => (
                  <span
                    key={index}
                    style={{
                      display: "inline-block",
                      background: "#2563eb",
                      padding: "8px 16px",
                      margin: "6px",
                      borderRadius: "20px",
                    }}
                  >
                    {word}
                  </span>
                ))}
              </div>
            </div>

            {/* COMMENTS */}
            <div
              style={{
                background: "rgba(255,255,255,0.05)",
                padding: "30px",
                borderRadius: "14px",
              }}
            >
              <h2>Sample Comments</h2>

              {data.sample_comments.map((comment, index) => (
                <div
                  key={index}
                  style={{
                    background: "rgba(31,41,55,0.9)",
                    padding: "20px",
                    marginBottom: "18px",
                    borderRadius: "12px",
                  }}
                >
                  <p>{comment.text}</p>
                  <strong>
                    Sentiment:{" "}
                    <span
                      style={{
                        color:
                          comment.sentiment === "positive"
                            ? "#22c55e"
                            : comment.sentiment === "negative"
                            ? "#ef4444"
                            : "#facc15",
                      }}
                    >
                      {comment.sentiment}
                    </span>
                  </strong>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;