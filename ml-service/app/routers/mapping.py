import logging
import os
import hmac
import hashlib
import base64
import json
import time
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel
from app.core.search import search_similar_icd11, search_reverse_namaste, get_db_connection

import csv
import io
from fastapi import UploadFile, File
from fastapi.responses import Response


router = APIRouter()

REVIEWER_PASSWORD = os.environ.get("REVIEWER_PASSWORD", "ayulink2026")
JWT_SECRET = os.environ.get("REVIEWER_JWT_SECRET", "ayulink_expert_secret_key").encode()


def _create_reviewer_token(email: str) -> str:
    payload = {
        "sub": email,
        "role": "expert_reviewer",
        "exp": int(time.time()) + 86400,
    }
    b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode()
    sig = hmac.new(JWT_SECRET, b64.encode(), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_reviewer_token(authorization: str = Header(default="")) -> str:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid reviewer token")
    token = authorization.split(" ", 1)[1].strip()
    parts = token.split(".")
    if len(parts) != 2:
        raise HTTPException(status_code=401, detail="Malformed token")
    b64, sig = parts
    expected_sig = hmac.new(JWT_SECRET, b64.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        raise HTTPException(status_code=401, detail="Invalid token signature")
    payload = json.loads(base64.urlsafe_b64decode(b64.encode()).decode())
    if payload.get("exp", 0) < time.time():
        raise HTTPException(status_code=401, detail="Session expired, please log in again")
    return payload.get("sub", "reviewer")


class MapRequest(BaseModel):
    term: str
    tradition: str = "Unknown"


class Candidate(BaseModel):
    code: str
    term: str
    confidence: float


class MapResponse(BaseModel):
    query: str
    results: list[Candidate]


class ReviewFeedback(BaseModel):
    namaste_term: str
    icd11_code: str
    icd11_term: str
    tradition: str
    confidence_score: float
    status: str


class ReviewerLoginRequest(BaseModel):
    email: str = "reviewer@ayulink.org"
    password: str


class ExpertFeedbackRequest(BaseModel):
    namaste_code: str = ""
    namaste_term: str
    tradition: str = "Ayurveda"
    icd11_code: str
    icd11_term: str = ""
    confidence_score: float = 0.0
    status: str  # APPROVED | REJECTED | CORRECTED


@router.post("/api/auth/login")
def reviewer_login(req: ReviewerLoginRequest):
    if not hmac.compare_digest(req.password.strip(), REVIEWER_PASSWORD):
        raise HTTPException(status_code=401, detail="Invalid reviewer password")
    token = _create_reviewer_token(req.email.strip() or "reviewer@ayulink.org")
    return {
        "token": token,
        "reviewer": req.email.strip() or "reviewer@ayulink.org",
        "role": "expert_reviewer",
    }


@router.post("/api/map")
def map_term(request: MapRequest):
    if not request.term.strip():
        raise HTTPException(status_code=400, detail="Search term cannot be empty")
        
    trad = getattr(request, "tradition", "Ayurveda")
    candidates = search_similar_icd11(request.term, tradition=trad, top_k=5)
    
    # --- PHASE 5: File-Based Diagnostic Logger ---
    status_file = os.path.join(os.getcwd(), "db_status.txt")
    
    try:
        first = candidates[0] if candidates else None
        if isinstance(first, dict):
            top_code = first.get("code")
            raw_conf = first.get("confidence", first.get("score", 0.0))
        elif first:
            top_code = getattr(first, "code", None)
            raw_conf = getattr(first, "confidence", getattr(first, "score", 0.0))
        else:
            top_code = None
            raw_conf = 0.0
            
        top_conf = round(float(raw_conf), 3)
            
        conn = get_db_connection()
        cur = conn.cursor()
        
        cur.execute("""
            INSERT INTO query_log (search_term, tradition, matched_code, confidence)
            VALUES (%s, %s, %s, %s)
        """, (request.term, trad, top_code, top_conf))
        
        conn.commit()
        cur.close()
        conn.close()
        
        with open(status_file, "w") as f:
            f.write(f"SUCCESS: Successfully saved '{request.term}' to the database!")
            
    except Exception as e:
        with open(status_file, "w") as f:
            f.write(f"DATABASE CRASH ERROR:\n{str(e)}")
    # ----------------------------------------
        
    return {"query": request.term, "results": candidates}


@router.get("/api/reverse")
def reverse_lookup(code: str = "", q: str = "", tradition: str = "All"):
    """
    Reverse lookup endpoint: GET /api/reverse?code=SM16&tradition=Ayurveda
    """
    lookup_query = (code or q).strip()
    if not lookup_query:
        raise HTTPException(status_code=400, detail="ICD-11 code or term is required")

    try:
        return search_reverse_namaste(lookup_query, tradition=tradition, top_k=6)
    except Exception as e:
        logging.error(f"Reverse lookup failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/reviews")
def get_reviews():
    """
    Fetches all expert reviews from the database to build the Gold Set.
    """
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        sql = """
            SELECT id, namaste_term, icd11_code, icd11_term, tradition, confidence_score, status, reviewed_at
            FROM mapping_reviews 
            ORDER BY reviewed_at DESC;
        """
        cur.execute(sql)
        results = cur.fetchall()
        
        reviews = []
        for row in results:
            reviews.append({
                "id": row[0],
                "namaste_term": row[1],
                "icd11_code": row[2],
                "icd11_term": row[3],
                "tradition": row[4],
                "confidence_score": float(row[5]) if row[5] else 0.0,
                "status": row[6],
                "reviewed_at": row[7].isoformat() if row[7] else None
            })
        return {"reviews": reviews}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        cur.close()
        conn.close()


@router.get("/api/priority/unreviewed")
def get_unreviewed_priority(
    limit: int = 25,
    authorization: str = Header(default=""),
):
    """
    Returns flashcard review queue (when Bearer token provided) and priority unreviewed terms.
    """
    if authorization.startswith("Bearer "):
        verify_reviewer_token(authorization)

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        # 1. Priority unreviewed search logs (for AdminDashboard compatibility)
        cur.execute("""
            SELECT ql.search_term, MAX(ql.tradition) as tradition, COUNT(*) as query_count
            FROM query_log ql
            LEFT JOIN mapping_reviews mr 
              ON mr.namaste_term ILIKE ql.search_term AND mr.status = 'APPROVED'
            WHERE mr.id IS NULL
            GROUP BY ql.search_term
            ORDER BY query_count DESC
            LIMIT 50;
        """)
        unreviewed_logs = [
            {"term": row[0], "tradition": row[1], "query_count": row[2]}
            for row in cur.fetchall()
        ]

        # 2. Flashcard queue of unreviewed NAMASTE concepts paired with top ICD-11 TM2 match
        cur.execute("""
            WITH reviewed AS (
                SELECT LOWER(namaste_term) AS term_lower
                FROM mapping_reviews
                WHERE status IN ('APPROVED', 'REJECTED')
            )
            SELECT
                c.code AS namaste_code,
                c.term AS namaste_term,
                INITCAP(REPLACE(r.system, 'NAMASTE_', '')) AS tradition,
                tm.code AS suggested_code,
                tm.term AS suggested_term,
                ROUND((1 - (c.embedding <=> tm.embedding))::numeric, 4) AS confidence
            FROM terminology_concepts c
            JOIN terminology_releases r ON c.release_id = r.id
            CROSS JOIN LATERAL (
                SELECT t.code, t.term, t.embedding
                FROM terminology_concepts t
                JOIN terminology_releases tr ON t.release_id = tr.id
                WHERE tr.system = 'ICD11_TM2'
                  AND t.embedding IS NOT NULL
                ORDER BY t.embedding <=> c.embedding
                LIMIT 1
            ) tm
            WHERE r.system != 'ICD11_TM2'
              AND c.embedding IS NOT NULL
              AND LOWER(c.term) NOT IN (SELECT term_lower FROM reviewed)
            ORDER BY c.code ASC
            LIMIT %s;
        """, (limit,))
        queue = [
            {
                "namaste_code": row[0],
                "namaste_term": row[1],
                "tradition": row[2],
                "icd11_code": row[3],
                "icd11_term": row[4],
                "confidence": float(row[5] or 0.72),
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT COUNT(*) FROM mapping_reviews;")
        total_reviewed = cur.fetchone()[0] or 0

        return {
            "unreviewed": unreviewed_logs,
            "queue": queue,
            "total_reviewed": total_reviewed,
            "target_goal": 200,
        }
    finally:
        cur.close()
        conn.close()


@router.post("/api/feedback")
def submit_expert_feedback(
    req: ExpertFeedbackRequest,
    authorization: str = Header(default=""),
):
    """
    JWT-protected endpoint for Expert Review Portal flashcard decisions.
    """
    reviewer_email = verify_reviewer_token(authorization)
    conn = get_db_connection()
    conn.autocommit = True
    cur = conn.cursor()
    try:
        db_status = "APPROVED" if req.status in ("APPROVED", "CORRECTED") else "REJECTED"
        final_conf = 0.98 if req.status == "CORRECTED" else req.confidence_score
        cur.execute(
            """
            INSERT INTO mapping_reviews
                (namaste_term, icd11_code, icd11_term, tradition, confidence_score, status)
            VALUES (%s, %s, %s, %s, %s, %s);
            """,
            (
                req.namaste_term,
                req.icd11_code.strip().upper(),
                req.icd11_term or f"Expert override by {reviewer_email}",
                req.tradition,
                final_conf,
                db_status,
            ),
        )
        return {"ok": True, "status": db_status, "reviewer": reviewer_email}
    except Exception as e:
        logging.error(f"Failed to save expert feedback: {e}")
        raise HTTPException(status_code=500, detail="Database insertion failed")
    finally:
        cur.close()
        conn.close()


@router.post("/api/review")
def submit_review(feedback: ReviewFeedback):
    """
    Receives APPROVED or REJECTED feedback from the Admin/Dashboard UI 
    and saves it to the mapping_reviews table.
    """
    conn = get_db_connection()
    conn.autocommit = True
    cur = conn.cursor()
    try:
        cur.execute("""
            INSERT INTO mapping_reviews 
            (namaste_term, icd11_code, icd11_term, tradition, confidence_score, status)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            feedback.namaste_term,
            feedback.icd11_code,
            feedback.icd11_term,
            feedback.tradition,
            feedback.confidence_score,
            feedback.status
        ))
        return {"message": f"Successfully recorded {feedback.status} for {feedback.namaste_term}"}
    except Exception as e:
        logging.error(f"Failed to save review: {e}")
        raise HTTPException(status_code=500, detail="Database insertion failed")
    finally:
        cur.close()
        conn.close()


@router.get("/api/suggest")
def suggest_terms(q: str = "", tradition: str = "Ayurveda", mode: str = "namaste"):
    """
    Autocomplete endpoint: GET /api/suggest?q=Jwa&tradition=Ayurveda&mode=namaste
    """
    clean_q = q.strip().lower()
    if len(clean_q) < 1:
        return {"suggestions": []}

    alt_q = clean_q.replace("jw", "jv").replace("sw", "sv").replace("w", "v")

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        p1 = f"%{clean_q}%"
        p2 = f"%{alt_q}%"
        pref1 = f"{clean_q}%"
        pref2 = f"{alt_q}%"

        if mode == "icd11":
            sql = """
                SELECT c.term, c.code, 'ICD-11 TM2' AS tradition
                FROM terminology_concepts c
                JOIN terminology_releases r ON c.release_id = r.id
                WHERE r.system = 'ICD11_TM2'
                  AND (c.term ILIKE %s OR c.normalized_term ILIKE %s OR c.code ILIKE %s)
                GROUP BY c.term, c.code
                ORDER BY
                  MIN(CASE WHEN c.code ILIKE %s OR c.normalized_term ILIKE %s THEN 0 ELSE 1 END),
                  c.term ASC
                LIMIT 10;
            """
            cur.execute(sql, (p1, p1, p1, pref1, pref1))
        else:
            if tradition and tradition.lower() != "all":
                trad_pattern = f"%{tradition}%"
                sql = """
                    SELECT c.term, c.code, %s AS tradition
                    FROM terminology_concepts c
                    JOIN terminology_releases r ON c.release_id = r.id
                    WHERE r.system != 'ICD11_TM2'
                      AND r.system ILIKE %s
                      AND (
                        c.normalized_term ILIKE %s
                        OR c.normalized_term ILIKE %s
                        OR c.term ILIKE %s
                        OR c.code ILIKE %s
                      )
                    GROUP BY c.term, c.code
                    ORDER BY
                      MIN(CASE WHEN c.normalized_term ILIKE %s OR c.normalized_term ILIKE %s THEN 0 ELSE 1 END),
                      c.term ASC
                    LIMIT 10;
                """
                cur.execute(sql, (tradition, trad_pattern, p1, p2, p1, p1, pref1, pref2))
            else:
                sql = """
                    SELECT c.term, c.code, MIN(INITCAP(REPLACE(r.system, 'NAMASTE_', ''))) AS tradition
                    FROM terminology_concepts c
                    JOIN terminology_releases r ON c.release_id = r.id
                    WHERE r.system != 'ICD11_TM2'
                      AND (
                        c.normalized_term ILIKE %s
                        OR c.normalized_term ILIKE %s
                        OR c.term ILIKE %s
                        OR c.code ILIKE %s
                      )
                    GROUP BY c.term, c.code
                    ORDER BY
                      MIN(CASE WHEN c.normalized_term ILIKE %s OR c.normalized_term ILIKE %s THEN 0 ELSE 1 END),
                      c.term ASC
                    LIMIT 10;
                """
                cur.execute(sql, (p1, p2, p1, p1, pref1, pref2))

        rows = cur.fetchall()
        suggestions = [
            {"term": row[0], "code": row[1], "tradition": row[2]}
            for row in rows
        ]
        return {"suggestions": suggestions}
    except Exception as e:
        logging.error(f"Autocomplete failed: {e}")
        return {"suggestions": [], "error": str(e)}
    finally:
        cur.close()
        conn.close()


@router.get("/api/suggest/closest")
def suggest_closest_term(q: str = "", tradition: str = "Ayurveda", mode: str = "namaste"):
    """
    Trigram similarity fallback: GET /api/suggest/closest?q=Jwaar
    Returns the closest matching concept using PostgreSQL pg_trgm similarity().
    """
    clean_q = q.strip().lower()
    if not clean_q:
        return {"suggestion": None, "similarity": 0.0}

    alt_q = clean_q.replace("jw", "jv").replace("sw", "sv").replace("w", "v")

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        if mode == "icd11":
            sql = """
                SELECT c.term, c.code, similarity(LOWER(c.term), %s) AS sim
                FROM terminology_concepts c
                JOIN terminology_releases r ON c.release_id = r.id
                WHERE r.system = 'ICD11_TM2'
                ORDER BY sim DESC
                LIMIT 1;
            """
            cur.execute(sql, (clean_q,))
        else:
            if tradition and tradition.lower() != "all":
                trad_pattern = f"%{tradition}%"
                sql = """
                    SELECT c.term, c.code,
                           GREATEST(
                             similarity(c.normalized_term, %s),
                             similarity(c.normalized_term, %s)
                           ) AS sim
                    FROM terminology_concepts c
                    JOIN terminology_releases r ON c.release_id = r.id
                    WHERE r.system != 'ICD11_TM2'
                      AND r.system ILIKE %s
                    ORDER BY sim DESC
                    LIMIT 1;
                """
                cur.execute(sql, (clean_q, alt_q, trad_pattern))
            else:
                sql = """
                    SELECT c.term, c.code,
                           GREATEST(
                             similarity(c.normalized_term, %s),
                             similarity(c.normalized_term, %s)
                           ) AS sim
                    FROM terminology_concepts c
                    JOIN terminology_releases r ON c.release_id = r.id
                    WHERE r.system != 'ICD11_TM2'
                    ORDER BY sim DESC
                    LIMIT 1;
                """
                cur.execute(sql, (clean_q, alt_q))

        row = cur.fetchone()
        if row and float(row[2]) >= 0.25:
            return {
                "suggestion": row[1] if mode == "icd11" else row[0],
                "code": row[1],
                "similarity": round(float(row[2]), 4),
            }
        return {"suggestion": None, "similarity": 0.0}
    except Exception as e:
        logging.error(f"Closest suggestion failed: {e}")
        return {"suggestion": None, "similarity": 0.0}
    finally:
        cur.close()
        conn.close()
@router.get("/api/concepts")
def browse_concepts(
    tradition: str = "Ayurveda",
    page: int = 1,
    limit: int = 25,
    filter_text: str = "",
):
    """
    Paginated Tradition Explorer: GET /api/concepts?tradition=Ayurveda&page=1&limit=25
    Returns NAMASTE concepts for the selected tradition paired with their confirmed or top semantic ICD-11 TM2 match.
    """
    safe_page = max(page, 1)
    safe_limit = min(max(limit, 5), 100)
    offset = (safe_page - 1) * safe_limit
    trad_pattern = f"%{tradition}%"
    search_pattern = f"%{filter_text.strip().lower()}%"

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT COUNT(*)
            FROM terminology_concepts c
            JOIN terminology_releases r ON c.release_id = r.id
            WHERE r.system != 'ICD11_TM2'
              AND r.system ILIKE %s
              AND (%s = '%%' OR c.normalized_term ILIKE %s OR c.code ILIKE %s);
            """,
            (trad_pattern, search_pattern, search_pattern, search_pattern),
        )
        total = cur.fetchone()[0] or 0

        sql = """
            SELECT
                c.code,
                c.term,
                INITCAP(REPLACE(r.system, 'NAMASTE_', '')) AS tradition,
                COALESCE(mr.icd11_code, tm.code) AS tm2_code,
                COALESCE(mr.icd11_term, tm.term) AS tm2_term,
                CASE
                    WHEN mr.icd11_code IS NOT NULL THEN COALESCE(mr.confidence_score, 0.95)
                    WHEN tm.sim IS NOT NULL THEN ROUND(tm.sim::numeric, 4)
                    ELSE 0.0
                END AS confidence,
                (mr.icd11_code IS NOT NULL) AS verified
            FROM terminology_concepts c
            JOIN terminology_releases r ON c.release_id = r.id
            LEFT JOIN LATERAL (
                SELECT icd11_code, icd11_term, confidence_score
                FROM mapping_reviews
                WHERE namaste_term ILIKE c.term AND status = 'APPROVED'
                ORDER BY confidence_score DESC
                LIMIT 1
            ) mr ON TRUE
            LEFT JOIN LATERAL (
                SELECT t.code, t.term, 1 - (t.embedding <=> c.embedding) AS sim
                FROM terminology_concepts t
                JOIN terminology_releases tr ON t.release_id = tr.id
                WHERE tr.system = 'ICD11_TM2'
                  AND c.embedding IS NOT NULL
                  AND t.embedding IS NOT NULL
                ORDER BY t.embedding <=> c.embedding
                LIMIT 1
            ) tm ON mr.icd11_code IS NULL
            WHERE r.system != 'ICD11_TM2'
              AND r.system ILIKE %s
              AND (%s = '%%' OR c.normalized_term ILIKE %s OR c.code ILIKE %s)
            ORDER BY c.code ASC
            LIMIT %s OFFSET %s;
        """
        cur.execute(
            sql,
            (
                trad_pattern,
                search_pattern,
                search_pattern,
                search_pattern,
                safe_limit,
                offset,
            ),
        )
        rows = cur.fetchall()
        concepts = [
            {
                "namaste_code": row[0],
                "namaste_term": row[1],
                "tradition": row[2],
                "code": row[3] or "N/A",
                "term": row[4] or "Pending mapping",
                "confidence": float(row[5] or 0.0),
                "verified": bool(row[6]),
            }
            for row in rows
        ]

        return {
            "tradition": tradition,
            "page": safe_page,
            "limit": safe_limit,
            "total": total,
            "total_pages": max((total + safe_limit - 1) // safe_limit, 1),
            "concepts": concepts,
        }
    finally:
        cur.close()
        conn.close()

@router.get("/api/priority/leaderboard")
def get_unmapped_leaderboard(limit: int = 20):
    """
    Public Leaderboard: GET /api/priority/leaderboard
    Returns the top 20 most-searched NAMASTE terms that still lack an APPROVED Gold Set mapping.
    """
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        sql = """
            SELECT
                MIN(ql.search_term) AS term,
                COALESCE(MAX(NULLIF(ql.tradition, 'Unknown')), 'Ayurveda') AS tradition,
                COUNT(*) AS times_searched,
                MAX(ql.matched_code) AS top_suggested_code,
                ROUND(AVG(ql.confidence)::numeric, 4) AS avg_confidence
            FROM query_log ql
            LEFT JOIN mapping_reviews mr
              ON LOWER(mr.namaste_term) = LOWER(ql.search_term)
             AND mr.status = 'APPROVED'
            WHERE mr.id IS NULL
              AND TRIM(ql.search_term) != ''
            GROUP BY LOWER(ql.search_term)
            ORDER BY times_searched DESC, term ASC
            LIMIT %s;
        """
        cur.execute(sql, (limit,))
        rows = cur.fetchall()
        leaderboard = [
            {
                "rank": idx + 1,
                "term": row[0],
                "tradition": row[1],
                "times_searched": int(row[2]),
                "suggested_code": row[3] or "SM16",
                "avg_confidence": float(row[4] or 0.0),
                "status": "Needs Expert Review",
            }
            for idx, row in enumerate(rows)
        ]
        return {"leaderboard": leaderboard}
    finally:
        cur.close()
        conn.close()
def _resolve_compare_item(cur, identifier: str):
    clean = identifier.strip()
    if not clean:
        return None

    # 1. Try matching by concept code or exact/normalized term in terminology_concepts
    cur.execute(
        """
        SELECT
            c.code,
            c.term,
            INITCAP(REPLACE(r.system, 'NAMASTE_', '')) AS tradition,
            COALESCE(c.description, 'Traditional clinical diagnosis indexed in NAMASTE portal.') AS description,
            c.embedding
        FROM terminology_concepts c
        JOIN terminology_releases r ON c.release_id = r.id
        WHERE r.system != 'ICD11_TM2'
          AND (c.code ILIKE %s OR c.term ILIKE %s OR c.normalized_term = LOWER(%s))
        ORDER BY CASE WHEN c.code ILIKE %s THEN 0 ELSE 1 END
        LIMIT 1;
        """,
        (clean, clean, clean, clean),
    )
    row = cur.fetchone()

    if row:
        n_code, n_term, trad, desc, emb = row
    else:
        n_code = "CUSTOM"
        n_term = clean
        trad = "Ayurveda"
        desc = "Custom clinical query term."
        emb = None

    # 2. Check confirmed Gold Set mapping first
    cur.execute(
        """
        SELECT mr.icd11_code, mr.icd11_term, mr.confidence_score, cw.icd10_code
        FROM mapping_reviews mr
        LEFT JOIN icd_crosswalk cw ON mr.icd11_code = cw.icd11_code
        WHERE mr.namaste_term ILIKE %s AND mr.status = 'APPROVED'
        ORDER BY mr.confidence_score DESC
        LIMIT 1;
        """,
        (n_term,),
    )
    rev = cur.fetchone()

    if rev:
        return {
            "namaste_code": n_code,
            "namaste_term": n_term,
            "tradition": trad,
            "description": desc,
            "icd11_code": rev[0],
            "icd11_term": rev[1],
            "confidence": float(rev[2] or 0.95),
            "icd10_code": rev[3] or "N/A",
            "verified": True,
        }

    # 3. Fallback to nearest pgvector TM2 match
    if emb is not None:
        cur.execute(
            """
            SELECT t.code, t.term, 1 - (t.embedding <=> %s::vector) AS sim, cw.icd10_code
            FROM terminology_concepts t
            JOIN terminology_releases tr ON t.release_id = tr.id
            LEFT JOIN icd_crosswalk cw ON t.code = cw.icd11_code
            WHERE tr.system = 'ICD11_TM2' AND t.embedding IS NOT NULL
            ORDER BY t.embedding <=> %s::vector
            LIMIT 1;
            """,
            (emb, emb),
        )
    else:
        from app.embeddings.embedder import generate_embedding
        q_vec = str(generate_embedding(n_term))
        cur.execute(
            """
            SELECT t.code, t.term, 1 - (t.embedding <=> %s::vector) AS sim, cw.icd10_code
            FROM terminology_concepts t
            JOIN terminology_releases tr ON t.release_id = tr.id
            LEFT JOIN icd_crosswalk cw ON t.code = cw.icd11_code
            WHERE tr.system = 'ICD11_TM2' AND t.embedding IS NOT NULL
            ORDER BY t.embedding <=> %s::vector
            LIMIT 1;
            """,
            (q_vec, q_vec),
        )

    tm = cur.fetchone()
    return {
        "namaste_code": n_code,
        "namaste_term": n_term,
        "tradition": trad,
        "description": desc,
        "icd11_code": tm[0] if tm else "N/A",
        "icd11_term": tm[1] if tm else "No match found",
        "confidence": round(float(tm[2]), 4) if tm else 0.0,
        "icd10_code": (tm[3] if tm and tm[3] else "N/A"),
        "verified": False,
    }


@router.get("/api/compare")
def compare_terms(a: str = "", b: str = ""):
    """
    Side-by-side term comparison: GET /api/compare?a=EC-3.27&b=EC-3.1
    """
    if not a.strip() or not b.strip():
        raise HTTPException(status_code=400, detail="Both 'a' and 'b' parameters are required")

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        term_a = _resolve_compare_item(cur, a)
        term_b = _resolve_compare_item(cur, b)
        return {"a": term_a, "b": term_b}
    finally:
        cur.close()
        conn.close()
@router.post("/api/map/batch")
async def batch_map_csv(file: UploadFile = File(...)):
    """
    Batch Mapping CSV Upload: POST /api/map/batch
    Accepts multipart/form-data CSV file of NAMASTE codes/terms and returns
    a mapped CSV file attachment with ICD-11 TM2 codes, descriptions, ICD-10 crosswalks, and confidence scores.
    """
    raw_bytes = await file.read()
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw_bytes.decode("latin-1")

    lines = [line for line in text.splitlines() if line.strip()]
    if not lines:
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty")

    reader = csv.reader(io.StringIO("\n".join(lines)))
    all_rows = list(reader)
    if not all_rows:
        raise HTTPException(status_code=400, detail="No rows found in CSV")

    # Detect header row vs headerless list
    first_lower = [c.strip().lower() for c in all_rows[0]]
    header_keywords = {"code", "namaste_code", "term", "namaste_term", "tradition", "diagnosis", "disease"}
    has_header = any(col in header_keywords for col in first_lower)

    code_idx = None
    term_idx = None
    trad_idx = None

    if has_header:
        for idx, col in enumerate(first_lower):
            if col in ("namaste_code", "code"):
                code_idx = idx
            elif col in ("namaste_term", "term", "diagnosis", "disease"):
                term_idx = idx
            elif col == "tradition":
                trad_idx = idx
        data_rows = all_rows[1:]
    else:
        # Assume column 0 is code or term, optional column 1 is term/tradition
        code_idx = 0
        term_idx = 1 if len(all_rows[0]) > 1 else 0
        data_rows = all_rows

    if not data_rows:
        raise HTTPException(status_code=400, detail="CSV contains a header but no data rows")

    # Cap at 250 rows per batch upload to keep local response fast
    data_rows = data_rows[:250]

    conn = get_db_connection()
    cur = conn.cursor()

    output_buffer = io.StringIO()
    writer = csv.writer(output_buffer)
    writer.writerow([
        "Input Code",
        "NAMASTE Term",
        "Tradition",
        "ICD-11 TM2 Code",
        "TM2 Description",
        "ICD-10 Crosswalk",
        "Confidence (%)",
        "Match Source",
    ])

    try:
        for row in data_rows:
            if not any(cell.strip() for cell in row):
                continue

            raw_code = row[code_idx].strip() if (code_idx is not None and code_idx < len(row)) else ""
            raw_term = row[term_idx].strip() if (term_idx is not None and term_idx < len(row)) else ""
            raw_trad = row[trad_idx].strip() if (trad_idx is not None and trad_idx < len(row)) else "Ayurveda"
            tradition = raw_trad.capitalize() if raw_trad else "Ayurveda"

            resolved_code = raw_code or "N/A"
            resolved_term = raw_term

            # If a NAMASTE code was given (e.g., EC-3.27 or NAMC001), look up its clinical term in DB
            if raw_code:
                cur.execute(
                    """
                    SELECT c.code, c.term, INITCAP(REPLACE(r.system, 'NAMASTE_', ''))
                    FROM terminology_concepts c
                    JOIN terminology_releases r ON c.release_id = r.id
                    WHERE r.system != 'ICD11_TM2'
                      AND (c.code ILIKE %s OR c.term ILIKE %s)
                    ORDER BY CASE WHEN c.code ILIKE %s THEN 0 ELSE 1 END
                    LIMIT 1;
                    """,
                    (raw_code, raw_code, raw_code),
                )
                db_concept = cur.fetchone()
                if db_concept:
                    resolved_code = db_concept[0]
                    if not resolved_term:
                        resolved_term = db_concept[1]
                    if not raw_trad:
                        tradition = db_concept[2]

            if not resolved_term:
                resolved_term = raw_code

            if not resolved_term:
                continue

            # 1. Check confirmed Gold Set mapping first
            cur.execute(
                """
                SELECT mr.icd11_code, mr.icd11_term, mr.confidence_score, cw.icd10_code
                FROM mapping_reviews mr
                LEFT JOIN icd_crosswalk cw ON mr.icd11_code = cw.icd11_code
                WHERE mr.namaste_term ILIKE %s AND mr.status = 'APPROVED'
                ORDER BY mr.confidence_score DESC
                LIMIT 1;
                """,
                (resolved_term,),
            )
            gold = cur.fetchone()

            if gold:
                writer.writerow([
                    resolved_code,
                    resolved_term,
                    tradition,
                    gold[0],
                    gold[1],
                    gold[3] or "N/A",
                    f"{float(gold[2] or 0.95) * 100:.1f}%",
                    "Gold Set Verified",
                ])
                continue

            # 2. Semantic + multi-signal fallback via search_similar_icd11
            candidates = search_similar_icd11(resolved_term, tradition=tradition, top_k=1)
            if candidates:
                top = candidates[0]
                writer.writerow([
                    resolved_code,
                    resolved_term,
                    tradition,
                    top["code"],
                    top["term"],
                    top.get("icd10_code", "N/A"),
                    f"{top['confidence'] * 100:.1f}%",
                    "AI Semantic Match",
                ])
            else:
                writer.writerow([
                    resolved_code,
                    resolved_term,
                    tradition,
                    "UNMAPPED",
                    "No candidate found",
                    "N/A",
                    "0.0%",
                    "Unmapped",
                ])

        csv_bytes = output_buffer.getvalue().encode("utf-8")
        return Response(
            content=csv_bytes,
            media_type="text/csv",
            headers={
                "Content-Disposition": 'attachment; filename="ayulink_batch_mappings.csv"'
            },
        )
    finally:
        cur.close()
        conn.close()

        