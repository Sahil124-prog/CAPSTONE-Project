import { Router } from "express";

const router = Router();

router.get("/unreviewed", async (req, res) => {
    try {
        const limit = req.query.limit || 25;

        // Step 1: get unreviewed terms
        const priorityRes = await fetch(
            `http://ayulink-ml:8000/api/priority/unreviewed?limit=${limit}`
        );
        if (!priorityRes.ok) {
            return res.status(priorityRes.status).json({ error: "ML service error" });
        }
        const priorityData = await priorityRes.json();
        const terms = priorityData.unreviewed || [];

        // Step 2: enrich each term by calling /map to get ICD-11 suggestion
        const enriched = await Promise.all(
            terms.map(async (item) => {
                try {
                    const mapRes = await fetch("http://ayulink-ml:8000/api/map", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            term: item.term,
                            tradition: item.tradition,
                        }),
                    });

                    if (!mapRes.ok) return null;
                    const mapData = await mapRes.json();
                    const top = mapData.results?.[0] || mapData[0] || {};

                    return {
                        namaste_code: top.namaste_code || item.term,
                        namaste_term: item.term,
                        tradition: item.tradition,
                        icd11_code: top.icd11_code || top.code || "N/A",
                        icd11_term: top.icd11_term || top.term || "No match found",
                        confidence: top.confidence || top.score || 0,
                    };
                } catch {
                    return null;
                }
            })
        );

        res.json({
            unreviewed: enriched.filter(Boolean),
            total_reviewed: priorityData.total_reviewed || 0,
            target_goal: priorityData.target_goal || 200,
        });
    } catch (err) {
        console.error("Priority router error:", err);
        res.status(500).json({ error: "Failed to reach ML service" });
    }
});

export default router;