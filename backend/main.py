import json
import os
import uuid
from datetime import datetime, timedelta
from typing import Optional, List
from collections import Counter, defaultdict

from fastapi import FastAPI, HTTPException, Query, Request, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import init_db, get_db
from ai_engine import (
    CATEGORIES,
    CLASSIFICATION_RULES,
    classify_complaint,
    detect_similar_complaints,
    analyze_root_causes,
)
from seed_data import seed_demo_data, sync_intelligence_tables

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(
    title="GrievanceIQ AI API",
    description="AI-Powered Grievance Root-Cause Intelligence and Repeat-Complaint Prevention",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()
    seed_demo_data(reset_demo_only=False)


class StatusUpdatePayload(BaseModel):
    status: str
    note: Optional[str] = None
    updated_by: Optional[str] = "Admin"


class ClassificationUpdatePayload(BaseModel):
    category: str
    department: str
    priority: str
    main_issue: Optional[str] = None


class RecommendationUpdatePayload(BaseModel):
    status: str  # Pending, Approved, Rejected, Implemented
    admin_notes: Optional[str] = None
    impact_assessment: Optional[str] = None


class RootCauseVerifyPayload(BaseModel):
    verification_status: str  # Suspected Root Cause, Verified Root Cause, Dismissed
    verified_by: Optional[str] = "Admin"
    verification_notes: Optional[str] = None


class ImpactAssessmentPayload(BaseModel):
    recommendation_id: Optional[str] = None
    category: str
    department: str
    assessment_note: str
    observed_outcome: str
    assessed_by: Optional[str] = "Admin"


class AnalyzePreviewPayload(BaseModel):
    title: str
    description: str
    category: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = ""


def _row_to_complaint(row) -> dict:
    d = dict(row)
    d["keywords"] = json.loads(d["keywords"]) if d.get("keywords") else []
    d["similar_complaint_ids"] = json.loads(d["similar_complaint_ids"]) if d.get("similar_complaint_ids") else []
    d["is_repeat"] = bool(d.get("is_repeat", 0))
    d["is_demo"] = bool(d.get("is_demo", 0))
    return d


@app.get("/")
def health_check():
    return {
        "name": "GrievanceIQ AI",
        "tagline": "Detect the Cause. Prevent the Repeat.",
        "status": "running",
    }


@app.get("/meta")
def get_metadata():
    with get_db() as conn:
        depts = [dict(r) for r in conn.execute("SELECT * FROM Departments ORDER BY name;").fetchall()]
    return {
        "categories": CATEGORIES,
        "departments": depts,
        "statuses": ["Submitted", "Under Review", "In Progress", "Resolved", "Reopened"],
        "priorities": ["Critical", "High", "Medium", "Low"],
    }


@app.post("/analyze-preview")
def analyze_preview(payload: AnalyzePreviewPayload):
    classification = classify_complaint(
        payload.title, payload.description, payload.category, payload.department
    )
    with get_db() as conn:
        existing = [dict(r) for r in conn.execute("SELECT * FROM Complaints;").fetchall()]
    similarity = detect_similar_complaints(
        payload.title,
        payload.description,
        classification["final_category"],
        classification["final_department"],
        payload.location or "",
        existing,
        threshold=0.30,
    )
    return {"classification": classification, "repeat_check": similarity}


@app.post("/complaints")
async def create_complaint(request: Request):
    content_type = request.headers.get("content-type", "")
    attachment_name = None

    if "application/json" in content_type:
        body = await request.json()
        full_name = (body.get("full_name") or "").strip()
        title = (body.get("title") or "").strip()
        description = (body.get("description") or "").strip()
        department = (body.get("department") or "").strip()
        category = (body.get("category") or "").strip()
        location = (body.get("location") or "").strip()
        complaint_date = (body.get("complaint_date") or datetime.now().strftime("%Y-%m-%d")).strip()
        threshold = float(body.get("threshold") or 0.30)
    else:
        form = await request.form()
        full_name = str(form.get("full_name") or "").strip()
        title = str(form.get("title") or "").strip()
        description = str(form.get("description") or "").strip()
        department = str(form.get("department") or "").strip()
        category = str(form.get("category") or "").strip()
        location = str(form.get("location") or "").strip()
        complaint_date = str(form.get("complaint_date") or datetime.now().strftime("%Y-%m-%d")).strip()
        threshold = float(form.get("threshold") or 0.30)
        attachment = form.get("attachment")
        if attachment and hasattr(attachment, "filename") and attachment.filename:
            safe_name = f"{uuid.uuid4().hex[:8]}_{os.path.basename(attachment.filename)}"
            file_path = os.path.join(UPLOAD_DIR, safe_name)
            file_bytes = await attachment.read()
            with open(file_path, "wb") as f:
                f.write(file_bytes)
            attachment_name = attachment.filename

    if not full_name or not title or not description or not location:
        raise HTTPException(
            status_code=400,
            detail="Full name, complaint title, description, and location are required."
        )

    classification = classify_complaint(
        title,
        description,
        category if category else None,
        department if department else None,
    )

    with get_db() as conn:
        existing = [dict(r) for r in conn.execute("SELECT * FROM Complaints;").fetchall()]

        similarity = detect_similar_complaints(
            title,
            description,
            classification["final_category"],
            classification["final_department"],
            location,
            existing,
            threshold=threshold,
        )

        complaint_id = f"GRV-2026-{uuid.uuid4().hex[:5].upper()}"
        now_iso = datetime.now().isoformat()
        similar_ids = [m["id"] for m in similarity["matches"]]

        conn.execute("""
            INSERT INTO Complaints (
                id, full_name, title, description, department, category, location,
                complaint_date, attachment_name, status, priority, sentiment,
                main_issue, keywords, ai_category, ai_department,
                is_repeat, similar_complaint_ids, max_similarity, is_demo,
                response_hours, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?);
        """, (
            complaint_id,
            full_name,
            title,
            description,
            classification["final_department"],
            classification["final_category"],
            location,
            complaint_date,
            attachment_name,
            "Submitted",
            classification["priority"],
            classification["sentiment"],
            classification["main_issue"],
            json.dumps(classification["keywords"]),
            classification["ai_category"],
            classification["ai_department"],
            1 if similarity["is_repeat_detected"] else 0,
            json.dumps(similar_ids),
            similarity["max_similarity"],
            None,
            now_iso,
            now_iso,
        ))

        conn.execute("""
            INSERT INTO Complaint_Updates (complaint_id, previous_status, new_status, note, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?);
        """, (
            complaint_id,
            None,
            "Submitted",
            "Complaint registered and analyzed by GrievanceIQ AI.",
            full_name,
            now_iso,
        ))

        saved_row = conn.execute("SELECT * FROM Complaints WHERE id = ?;", (complaint_id,)).fetchone()

    sync_intelligence_tables()

    return {
        "message": "Complaint registered and analyzed successfully.",
        "complaint": _row_to_complaint(saved_row),
        "analysis": classification,
        "repeat_detection": similarity,
    }


@app.get("/complaints")
def list_complaints(
    search: Optional[str] = None,
    category: Optional[str] = None,
    department: Optional[str] = None,
    status: Optional[str] = None,
    source: Optional[str] = None,  # all, demo, live
):
    query = "SELECT * FROM Complaints WHERE 1=1"
    params: List = []

    if category and category != "All":
        query += " AND category = ?"
        params.append(category)
    if department and department != "All":
        query += " AND department = ?"
        params.append(department)
    if status and status != "All":
        query += " AND status = ?"
        params.append(status)
    if source == "demo":
        query += " AND is_demo = 1"
    elif source == "live":
        query += " AND is_demo = 0"
    if search and search.strip():
        s = f"%{search.strip()}%"
        query += " AND (id LIKE ? OR title LIKE ? OR description LIKE ? OR location LIKE ? OR full_name LIKE ?)"
        params.extend([s, s, s, s, s])

    query += " ORDER BY is_demo ASC, complaint_date DESC, created_at DESC;"

    with get_db() as conn:
        rows = conn.execute(query, params).fetchall()
    return {"complaints": [_row_to_complaint(r) for r in rows]}


@app.get("/complaints/{complaint_id}")
def get_complaint_detail(complaint_id: str, threshold: float = Query(0.30, ge=0.1, le=0.95)):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM Complaints WHERE id = ?;", (complaint_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Complaint not found")
        updates = [
            dict(u)
            for u in conn.execute(
                "SELECT * FROM Complaint_Updates WHERE complaint_id = ? ORDER BY updated_at DESC;",
                (complaint_id,),
            ).fetchall()
        ]
        all_rows = [dict(r) for r in conn.execute("SELECT * FROM Complaints;").fetchall()]

    complaint = _row_to_complaint(row)
    similarity = detect_similar_complaints(
        complaint["title"],
        complaint["description"],
        complaint["category"],
        complaint["department"],
        complaint["location"],
        all_rows,
        threshold=threshold,
        exclude_id=complaint_id,
    )
    return {
        "complaint": complaint,
        "updates": updates,
        "similar_complaints": similarity,
    }


@app.put("/complaints/{complaint_id}/status")
def update_complaint_status(complaint_id: str, payload: StatusUpdatePayload):
    valid_statuses = {"Submitted", "Under Review", "In Progress", "Resolved", "Reopened"}
    if payload.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {valid_statuses}")

    now_iso = datetime.now().isoformat()
    with get_db() as conn:
        row = conn.execute("SELECT * FROM Complaints WHERE id = ?;", (complaint_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Complaint not found")

        prev_status = row["status"]
        resp_hours = row["response_hours"]
        if payload.status in {"In Progress", "Resolved"} and resp_hours is None:
            try:
                created = datetime.fromisoformat(row["created_at"])
                resp_hours = round(max(1.0, (datetime.now() - created).total_seconds() / 3600.0), 1)
            except Exception:
                resp_hours = 12.0

        conn.execute(
            "UPDATE Complaints SET status = ?, response_hours = ?, updated_at = ? WHERE id = ?;",
            (payload.status, resp_hours, now_iso, complaint_id),
        )
        conn.execute(
            """
            INSERT INTO Complaint_Updates (complaint_id, previous_status, new_status, note, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?);
            """,
            (
                complaint_id,
                prev_status,
                payload.status,
                payload.note or f"Status updated from {prev_status} to {payload.status}",
                payload.updated_by or "Admin",
                now_iso,
            ),
        )
        updated = conn.execute("SELECT * FROM Complaints WHERE id = ?;", (complaint_id,)).fetchone()

    return {"message": "Status updated", "complaint": _row_to_complaint(updated)}


@app.put("/complaints/{complaint_id}/classification")
def update_complaint_classification(complaint_id: str, payload: ClassificationUpdatePayload):
    now_iso = datetime.now().isoformat()
    with get_db() as conn:
        row = conn.execute("SELECT * FROM Complaints WHERE id = ?;", (complaint_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Complaint not found")

        conn.execute(
            """
            UPDATE Complaints
            SET category = ?, department = ?, priority = ?, main_issue = ?, updated_at = ?
            WHERE id = ?;
            """,
            (
                payload.category,
                payload.department,
                payload.priority,
                payload.main_issue or row["main_issue"],
                now_iso,
                complaint_id,
            ),
        )
        conn.execute(
            """
            INSERT INTO Complaint_Updates (complaint_id, previous_status, new_status, note, updated_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?);
            """,
            (
                complaint_id,
                row["status"],
                row["status"],
                f"Admin manually corrected classification to {payload.category} / {payload.department} ({payload.priority}).",
                "Admin",
                now_iso,
            ),
        )
        updated = conn.execute("SELECT * FROM Complaints WHERE id = ?;", (complaint_id,)).fetchone()

    sync_intelligence_tables()
    return {"message": "Classification corrected", "complaint": _row_to_complaint(updated)}


@app.get("/analytics")
def get_analytics():
    with get_db() as conn:
        complaints = [_row_to_complaint(r) for r in conn.execute("SELECT * FROM Complaints;").fetchall()]
        root_causes = [dict(r) for r in conn.execute("SELECT * FROM Root_Cause_Analysis;").fetchall()]
        recommendations = [dict(r) for r in conn.execute("SELECT * FROM Recommendations;").fetchall()]

    total = len(complaints)
    live_count = sum(1 for c in complaints if not c["is_demo"])
    demo_count = sum(1 for c in complaints if c["is_demo"])
    resolved = sum(1 for c in complaints if c["status"] == "Resolved")
    pending = sum(1 for c in complaints if c["status"] != "Resolved")
    repeated = sum(1 for c in complaints if c["is_repeat"])

    # 1. Complaints over time (grouped by date)
    date_counts = defaultdict(lambda: {"total": 0, "repeated": 0, "live": 0, "demo": 0})
    for c in complaints:
        d = c["complaint_date"]
        date_counts[d]["total"] += 1
        if c["is_repeat"]:
            date_counts[d]["repeated"] += 1
        if c["is_demo"]:
            date_counts[d]["demo"] += 1
        else:
            date_counts[d]["live"] += 1
    over_time = [
        {"date": d, **vals} for d, vals in sorted(date_counts.items())
    ]

    # 2. Department-wise complaints
    dept_counts = defaultdict(lambda: {"total": 0, "resolved": 0, "pending": 0, "repeated": 0})
    for c in complaints:
        dept = c["department"]
        dept_counts[dept]["total"] += 1
        if c["status"] == "Resolved":
            dept_counts[dept]["resolved"] += 1
        else:
            dept_counts[dept]["pending"] += 1
        if c["is_repeat"]:
            dept_counts[dept]["repeated"] += 1
    by_department = [
        {"department": k, **v} for k, v in sorted(dept_counts.items(), key=lambda x: x[1]["total"], reverse=True)
    ]

    # 3. Category distribution
    cat_counts = Counter(c["category"] for c in complaints)
    by_category = [
        {"category": k, "count": v} for k, v in cat_counts.most_common()
    ]

    # 4. Repeat complaint analysis by category
    repeat_by_cat = defaultdict(lambda: {"unique": 0, "repeated": 0})
    for c in complaints:
        if c["is_repeat"]:
            repeat_by_cat[c["category"]]["repeated"] += 1
        else:
            repeat_by_cat[c["category"]]["unique"] += 1
    repeat_analysis = [
        {"category": k, **v} for k, v in sorted(repeat_by_cat.items(), key=lambda x: x[1]["repeated"], reverse=True)
    ]

    # 5. Root-cause distribution
    rc_distribution = [
        {
            "pattern": rc["pattern_title"],
            "category": rc["category"],
            "count": rc["related_count"],
            "status": rc["verification_status"],
        }
        for rc in sorted(root_causes, key=lambda x: x["related_count"], reverse=True)[:8]
    ]

    return {
        "summary": {
            "total_complaints": total,
            "live_complaints": live_count,
            "demo_complaints": demo_count,
            "pending_complaints": pending,
            "resolved_complaints": resolved,
            "repeated_complaints": repeated,
            "identified_root_causes": len(root_causes),
            "verified_root_causes": sum(1 for r in root_causes if r["verification_status"] == "Verified Root Cause"),
            "preventive_actions": len(recommendations),
            "implemented_actions": sum(1 for r in recommendations if r["status"] == "Implemented"),
        },
        "charts": {
            "complaints_over_time": over_time,
            "department_wise": by_department,
            "category_distribution": by_category,
            "repeat_analysis": repeat_analysis,
            "root_cause_distribution": rc_distribution,
        },
    }


@app.get("/repeat-detection")
def get_repeat_detection(
    complaint_id: Optional[str] = None,
    query_text: Optional[str] = None,
    category: Optional[str] = None,
    location: Optional[str] = None,
    threshold: float = Query(0.30, ge=0.10, le=0.95),
):
    with get_db() as conn:
        all_rows = [_row_to_complaint(r) for r in conn.execute("SELECT * FROM Complaints ORDER BY created_at DESC;").fetchall()]

    if complaint_id:
        target = next((c for c in all_rows if c["id"] == complaint_id), None)
        if not target:
            raise HTTPException(status_code=404, detail="Complaint not found")
        res = detect_similar_complaints(
            target["title"],
            target["description"],
            target["category"],
            target["department"],
            target["location"],
            all_rows,
            threshold=threshold,
            exclude_id=complaint_id,
        )
        return {"target": target, "detection": res}

    if query_text and query_text.strip():
        cls = classify_complaint(query_text, query_text, category, None)
        res = detect_similar_complaints(
            query_text,
            query_text,
            category or cls["final_category"],
            cls["final_department"],
            location or "",
            all_rows,
            threshold=threshold,
        )
        return {
            "target": {
                "title": query_text,
                "category": category or cls["final_category"],
                "department": cls["final_department"],
                "location": location or "Any",
            },
            "detection": res,
        }

    # Default: return all complaints that have repeat matches at current threshold
    flagged = []
    for c in all_rows:
        res = detect_similar_complaints(
            c["title"],
            c["description"],
            c["category"],
            c["department"],
            c["location"],
            all_rows,
            threshold=threshold,
            exclude_id=c["id"],
        )
        if res["is_repeat_detected"]:
            flagged.append({
                "complaint": c,
                "similar_count": res["similar_count"],
                "max_similarity": res["max_similarity"],
                "top_matches": res["matches"][:4],
            })

    return {
        "threshold": threshold,
        "total_flagged": len(flagged),
        "disclaimer": "Similarity does not automatically prove the complaints share the exact same underlying root cause.",
        "flagged_complaints": flagged,
    }


@app.get("/root-cause-analysis")
def get_root_cause_analysis():
    with get_db() as conn:
        rc_rows = [dict(r) for r in conn.execute("SELECT * FROM Root_Cause_Analysis ORDER BY related_count DESC;").fetchall()]
        complaints = [_row_to_complaint(r) for r in conn.execute("SELECT * FROM Complaints;").fetchall()]

    for rc in rc_rows:
        rc["affected_locations"] = json.loads(rc["affected_locations"])
        rc["related_complaint_ids"] = json.loads(rc["related_complaint_ids"])
        rc["common_keywords"] = json.loads(rc["common_keywords"])

    loc_counts = Counter(c["location"] for c in complaints if c.get("location"))
    dept_counts = Counter(c["department"] for c in complaints if c.get("department"))

    return {
        "reports": rc_rows,
        "location_patterns": [{"location": k, "count": v} for k, v in loc_counts.most_common(10)],
        "department_patterns": [{"department": k, "count": v} for k, v in dept_counts.most_common(10)],
        "note": "Unverified statistical clusters are labeled 'Suspected Root Cause' until verified by an administrator.",
    }


@app.put("/root-cause-analysis/{rc_id}/verify")
def verify_root_cause(rc_id: str, payload: RootCauseVerifyPayload):
    valid = {"Suspected Root Cause", "Verified Root Cause", "Dismissed"}
    if payload.verification_status not in valid:
        raise HTTPException(status_code=400, detail=f"Invalid verification status. Must be one of {valid}")

    now_iso = datetime.now().isoformat()
    with get_db() as conn:
        row = conn.execute("SELECT * FROM Root_Cause_Analysis WHERE id = ?;", (rc_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Root-cause report not found")

        conn.execute(
            """
            UPDATE Root_Cause_Analysis
            SET verification_status = ?, verified_by = ?, verification_notes = ?, updated_at = ?
            WHERE id = ?;
            """,
            (
                payload.verification_status,
                payload.verified_by or "Admin",
                payload.verification_notes,
                now_iso,
                rc_id,
            ),
        )
        updated = dict(conn.execute("SELECT * FROM Root_Cause_Analysis WHERE id = ?;", (rc_id,)).fetchone())
        updated["affected_locations"] = json.loads(updated["affected_locations"])
        updated["related_complaint_ids"] = json.loads(updated["related_complaint_ids"])
        updated["common_keywords"] = json.loads(updated["common_keywords"])

    return {"message": "Root-cause verification updated", "report": updated}


@app.get("/recommendations")
def get_recommendations():
    with get_db() as conn:
        rows = [dict(r) for r in conn.execute("SELECT * FROM Recommendations ORDER BY created_at DESC;").fetchall()]
    for r in rows:
        r["action_steps"] = json.loads(r["action_steps"])
    return {"recommendations": rows}


@app.put("/recommendations/{rec_id}")
def update_recommendation(rec_id: str, payload: RecommendationUpdatePayload):
    valid = {"Pending", "Approved", "Rejected", "Implemented"}
    if payload.status not in valid:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {valid}")

    now_iso = datetime.now().isoformat()
    with get_db() as conn:
        row = conn.execute("SELECT * FROM Recommendations WHERE id = ?;", (rec_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Recommendation not found")

        impl_at = row["implemented_at"]
        if payload.status == "Implemented" and not impl_at:
            impl_at = now_iso

        conn.execute(
            """
            UPDATE Recommendations
            SET status = ?, admin_notes = COALESCE(?, admin_notes),
                impact_assessment = COALESCE(?, impact_assessment),
                implemented_at = ?, updated_at = ?
            WHERE id = ?;
            """,
            (
                payload.status,
                payload.admin_notes,
                payload.impact_assessment,
                impl_at,
                now_iso,
                rec_id,
            ),
        )
        updated = dict(conn.execute("SELECT * FROM Recommendations WHERE id = ?;", (rec_id,)).fetchone())
        updated["action_steps"] = json.loads(updated["action_steps"])

    return {"message": f"Recommendation marked as {payload.status}", "recommendation": updated}


@app.get("/impact-monitoring")
def get_impact_monitoring():
    with get_db() as conn:
        complaints = [_row_to_complaint(r) for r in conn.execute("SELECT * FROM Complaints;").fetchall()]
        recs = [dict(r) for r in conn.execute("SELECT * FROM Recommendations;").fetchall()]
        assessments = [
            dict(r)
            for r in conn.execute("SELECT * FROM Impact_Assessments ORDER BY created_at DESC;").fetchall()
        ]

    # Compare earlier 15 days vs recent 15 days (or before/after implemented recommendation date)
    now = datetime.now()
    cutoff = (now - timedelta(days=14)).strftime("%Y-%m-%d")

    before_list = [c for c in complaints if c["complaint_date"] < cutoff]
    after_list = [c for c in complaints if c["complaint_date"] >= cutoff]

    before_repeats = sum(1 for c in before_list if c["is_repeat"])
    after_repeats = sum(1 for c in after_list if c["is_repeat"])

    before_resp = [c["response_hours"] for c in before_list if c.get("response_hours") is not None]
    after_resp = [c["response_hours"] for c in after_list if c.get("response_hours") is not None]

    avg_before_resp = round(sum(before_resp) / len(before_resp), 1) if before_resp else 0.0
    avg_after_resp = round(sum(after_resp) / len(after_resp), 1) if after_resp else 0.0

    # Weekly trend for chart
    weekly = defaultdict(lambda: {"total": 0, "repeated": 0, "resolved": 0})
    for c in complaints:
        try:
            dt = datetime.strptime(c["complaint_date"], "%Y-%m-%d")
            week_label = f"W{dt.isocalendar()[1]} ({dt.strftime('%b %d')[:6]})"
            # Group by Monday of week for clean sorting
            monday = (dt - timedelta(days=dt.weekday())).strftime("%Y-%m-%d")
        except Exception:
            monday = c["complaint_date"]
        weekly[monday]["total"] += 1
        if c["is_repeat"]:
            weekly[monday]["repeated"] += 1
        if c["status"] == "Resolved":
            weekly[monday]["resolved"] += 1

    trend = [{"period": k, **v} for k, v in sorted(weekly.items())]

    # Department response comparison
    dept_resp = defaultdict(list)
    for c in complaints:
        if c.get("response_hours") is not None:
            dept_resp[c["department"]].append(c["response_hours"])
    dept_response_times = [
        {"department": d, "avg_hours": round(sum(vals) / len(vals), 1), "samples": len(vals)}
        for d, vals in sorted(dept_resp.items())
    ]

    implemented_recs = [r for r in recs if r["status"] == "Implemented"]

    return {
        "comparison": {
            "cutoff_date": cutoff,
            "before_intervention": {
                "total_complaints": len(before_list),
                "repeated_complaints": before_repeats,
                "avg_response_hours": avg_before_resp,
            },
            "after_intervention": {
                "total_complaints": len(after_list),
                "repeated_complaints": after_repeats,
                "avg_response_hours": avg_after_resp,
            },
            "implemented_actions_count": len(implemented_recs),
        },
        "trend": trend,
        "department_response_times": dept_response_times,
        "assessments": assessments,
        "disclaimer": "Observed changes reflect database records before and after the reference period. Statistical reductions do not automatically prove causality; administrators should record verified field assessments.",
    }


@app.post("/impact-monitoring/assessment")
def create_impact_assessment(payload: ImpactAssessmentPayload):
    now_iso = datetime.now().isoformat()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO Impact_Assessments (
                recommendation_id, category, department, assessment_note,
                observed_outcome, assessed_by, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?);
            """,
            (
                payload.recommendation_id,
                payload.category,
                payload.department,
                payload.assessment_note,
                payload.observed_outcome,
                payload.assessed_by or "Admin",
                now_iso,
            ),
        )
        rows = [
            dict(r)
            for r in conn.execute("SELECT * FROM Impact_Assessments ORDER BY created_at DESC;").fetchall()
        ]
    return {"message": "Assessment recorded", "assessments": rows}


@app.post("/demo/reset")
def reset_demo():
    seed_demo_data(reset_demo_only=True)
    return {"message": "Demo data reset successfully. Live user-submitted complaints were preserved."}
