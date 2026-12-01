import { Router } from "express";

const router = Router();

router.get("/", async (req, res) => {
    try {
        const mlRes = await fetch("http://ayulink-ml:8000/api/review");

        if (!mlRes.ok) {
            return res.status(mlRes.status).json({ error: "ML service error" });
        }

        const data = await mlRes.json();
        res.json(data);
    } catch (err) {
        console.error("Review router error:", err);
        res.status(500).json({ error: "Failed to reach ML service" });
    }
});

export default router;