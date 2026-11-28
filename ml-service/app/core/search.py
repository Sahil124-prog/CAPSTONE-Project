import os
import psycopg2
from app.embeddings.embedder import generate_embedding
from app.scoring.formula import compute_confidence

def get_db_connection():
    return psycopg2.connect(
        host=os.environ.get("DB_HOST", "127.0.0.1"),
        port=os.environ.get("DB_PORT", "5433"),
        dbname=os.environ.get("DB_NAME", "ayulink"),
        user=os.environ.get("DB_USER", "ayulink"),
        password=os.environ.get("DB_PASSWORD", "change_me")
    )

def search_similar_icd11(query_term: str, tradition: str = "Ayurveda", top_k: int = 5):
    query_vector = generate_embedding(query_term)
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    try:
        # Added LEFT JOIN to fetch the ICD-10 crosswalk code
        sql = """
            WITH rejected_codes AS (
                SELECT icd11_code FROM mapping_reviews 
                WHERE namaste_term ILIKE %s AND status = 'REJECTED'
            ),
            icd_targets AS MATERIALIZED (
                SELECT c.code, c.term, c.embedding 
                FROM terminology_concepts c
                JOIN terminology_releases r ON c.release_id = r.id
                WHERE r.system = 'ICD11_TM2'
            )
            SELECT t.code, t.term, 1 - (t.embedding <=> %s::vector) AS semantic_similarity, cw.icd10_code 
            FROM icd_targets t
            LEFT JOIN icd_crosswalk cw ON t.code = cw.icd11_code
            WHERE t.code NOT IN (SELECT icd11_code FROM rejected_codes)
            ORDER BY t.embedding <=> %s::vector 
            LIMIT 15;
        """
        
        cur.execute(sql, (query_term, str(query_vector), str(query_vector)))
        results = cur.fetchall()
        
        scored_candidates = []
        for row in results:
            code = row[0]
            target_term = row[1]
            raw_semantic_score = float(row[2])
            icd10_crosswalk = row[3] if row[3] else "N/A"
            
            is_tradition_match = True if tradition != "Unknown" else False
            
            final_score = compute_confidence(
                semantic_score=raw_semantic_score,
                tradition_match=is_tradition_match,
                source_term=query_term,
                target_term=target_term
            )

            # Individual signal breakdown for UI hover tooltip & DetailPage
            q_tokens = set(query_term.lower().split())
            t_tokens = set(target_term.lower().split())
            morph_score = (
                len(q_tokens & t_tokens) / max(len(q_tokens | t_tokens), 1)
                if q_tokens and t_tokens else 0.0
            )
            if morph_score == 0.0 and query_term.lower()[:3] in target_term.lower():
                morph_score = 0.45

            tradition_bonus = 0.10 if is_tradition_match else 0.0
            freq_prior = 0.60 if icd10_crosswalk != "N/A" else 0.35
            
            scored_candidates.append({
                "code": code,
                "icd10_code": icd10_crosswalk,
                "term": target_term,
                "confidence": final_score,
                "raw_semantic": round(raw_semantic_score, 4),
                "breakdown": {
                    "semantic": round(max(raw_semantic_score, 0.0), 4),
                    "tradition_alignment": round(tradition_bonus, 4),
                    "morphology": round(morph_score, 4),
                    "frequency": round(freq_prior, 4)
                }
            })
            
        scored_candidates.sort(key=lambda x: x["confidence"], reverse=True)
        return scored_candidates[:top_k]
        
    finally:
        cur.close()
        conn.close()


def search_reverse_namaste(icd11_query: str, tradition: str = "All", top_k: int = 5):
    """
    Reverse lookup: Given an ICD-11 TM2 code (e.g., SM16) or clinical description,
    returns matching NAMASTE concepts (Ayurveda / Siddha / Unani).
    """
    conn = get_db_connection()
    cur = conn.cursor()

    try:
        clean_query = icd11_query.strip()

        # 1. Resolve ICD-11 code if the user typed a code like SM16 or TM1.1.2
        cur.execute(
            """
            SELECT c.code, c.term, cw.icd10_code
            FROM terminology_concepts c
            JOIN terminology_releases r ON c.release_id = r.id
            LEFT JOIN icd_crosswalk cw ON c.code = cw.icd11_code
            WHERE r.system = 'ICD11_TM2'
              AND (c.code ILIKE %s OR c.term ILIKE %s)
            LIMIT 1;
            """,
            (clean_query, f"%{clean_query}%")
        )
        tm2_row = cur.fetchone()
        resolved_code = tm2_row[0] if tm2_row else clean_query.upper()
        resolved_term = tm2_row[1] if tm2_row else clean_query
        icd10_crosswalk = tm2_row[2] if (tm2_row and tm2_row[2]) else "N/A"

        results = []
        seen_terms = set()

        # 2. Check confirmed/approved Gold Set mappings first
        if tradition and tradition.lower() != "all":
            cur.execute(
                """
                SELECT namaste_term, tradition, confidence_score
                FROM mapping_reviews
                WHERE icd11_code ILIKE %s AND status = 'APPROVED' AND tradition ILIKE %s
                ORDER BY confidence_score DESC;
                """,
                (resolved_code, f"%{tradition}%")
            )
        else:
            cur.execute(
                """
                SELECT namaste_term, tradition, confidence_score
                FROM mapping_reviews
                WHERE icd11_code ILIKE %s AND status = 'APPROVED'
                ORDER BY confidence_score DESC;
                """,
                (resolved_code,)
            )

        for row in cur.fetchall():
            n_term = row[0]
            seen_terms.add(n_term.lower())
            results.append({
                "namaste_code": "GOLD",
                "namaste_term": n_term,
                "tradition": row[1].capitalize() if row[1] else "Ayurveda",
                "code": resolved_code,
                "term": resolved_term,
                "icd10_code": icd10_crosswalk,
                "confidence": max(float(row[2] or 0.90), 0.90),
                "verified": True
            })

        # 3. Reverse pgvector semantic search across NAMASTE concepts
        query_vector = generate_embedding(resolved_term)
        tradition_filter = ""
        params = [str(query_vector)]

        if tradition and tradition.lower() != "all":
            tradition_filter = "AND r.system ILIKE %s"
            params.append(f"%{tradition}%")

        params.append(str(query_vector))
        params.append(top_k * 2)

        sql = f"""
            SELECT c.code, c.term, r.system, 1 - (c.embedding <=> %s::vector) AS sim
            FROM terminology_concepts c
            JOIN terminology_releases r ON c.release_id = r.id
            WHERE r.system != 'ICD11_TM2'
              AND c.embedding IS NOT NULL
              {tradition_filter}
            ORDER BY c.embedding <=> %s::vector
            LIMIT %s;
        """
        cur.execute(sql, tuple(params))

        for row in cur.fetchall():
            n_code, n_term, sys_name, sim = row
            if n_term.lower() in seen_terms:
                continue
            seen_terms.add(n_term.lower())
            clean_trad = sys_name.replace("NAMASTE_", "").capitalize() if sys_name else "Ayurveda"
            results.append({
                "namaste_code": n_code,
                "namaste_term": n_term,
                "tradition": clean_trad,
                "code": resolved_code,
                "term": resolved_term,
                "icd10_code": icd10_crosswalk,
                "confidence": round(float(sim), 4),
                "verified": False
            })

        return {
            "icd11_code": resolved_code,
            "icd11_term": resolved_term,
            "results": results[:top_k]
        }
    finally:
        cur.close()
        conn.close()