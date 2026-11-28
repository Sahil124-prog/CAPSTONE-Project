import { Router } from "express";
import pool from "../../config/db.js";

const router = Router();

// GET /api/concepts/:code — full concept details + confirmed mapping
router.get("/:code", async (req, res) => {
  const { code } = req.params;

  try {
    const conceptRes = await pool.query(
      `SELECT tc.*, tr.version AS release_version
       FROM terminology_concepts tc
       LEFT JOIN terminology_releases tr ON tc.release_id = tr.id
       WHERE tc.code = $1
       LIMIT 1`,
      [code]
    );

    if (conceptRes.rows.length === 0) {
      return res.status(404).json({ error: "Concept not found" });
    }

    const concept = conceptRes.rows[0];

    // Check confirmed_mappings (handles either namaste_code or tm2_code lookup)
    const mappingRes = await pool.query(
      `SELECT cm.*, ic.icd10_code, ic.icd10_term
       FROM confirmed_mappings cm
       LEFT JOIN icd_crosswalk ic ON cm.tm2_code = ic.tm2_code
       WHERE cm.namaste_code = $1 OR cm.tm2_code = $1
       ORDER BY cm.created_at DESC
       LIMIT 1`,
      [code]
    );

    res.json({
      concept,
      mapping: mappingRes.rows[0] || null,
    });
  } catch (err) {
    console.error("Error fetching concept details:", err);
    res.status(500).json({ error: "Failed to fetch concept details" });
  }
});

// GET /api/concepts/:code/related — other NAMASTE terms mapped to the same TM2 code
router.get("/:code/related", async (req, res) => {
  const { code } = req.params;

  try {
    // First resolve the TM2 code if a NAMASTE code was passed
    const tm2Lookup = await pool.query(
      `SELECT tm2_code FROM confirmed_mappings WHERE namaste_code = $1 LIMIT 1`,
      [code]
    );
    const targetTm2 = tm2Lookup.rows[0]?.tm2_code || code;

    const relatedRes = await pool.query(
      `SELECT DISTINCT tc.code, tc.term, tc.tradition, tc.name_original, cm.confidence
       FROM confirmed_mappings cm
       JOIN terminology_concepts tc ON cm.namaste_code = tc.code
       WHERE cm.tm2_code = $1 AND tc.code != $2
       LIMIT 10`,
      [targetTm2, code]
    );

    res.json({ related: relatedRes.rows });
  } catch (err) {
    console.error("Error fetching related concepts:", err);
    res.status(500).json({ error: "Failed to fetch related concepts" });
  }
});

export default router;