from datetime import datetime, timedelta
import json
from database import get_db
from ai_engine import classify_complaint, detect_similar_complaints, analyze_root_causes, build_recommendations_for_patterns

DEMO_DEPARTMENTS = [
    ("Municipal Water Board", "Water Supply", "R. K. Sharma", 24),
    ("Power & Energy Distribution Dept", "Electricity", "A. Verma", 18),
    ("Public Health & Medical Services", "Healthcare", "Dr. M. Nair", 12),
    ("Department of School & Higher Education", "Education", "S. Kulkarni", 48),
    ("Public Works & Urban Infrastructure", "Infrastructure", "V. Patel", 36),
    ("Transport & Mobility Authority", "Transportation", "P. Reddy", 24),
    ("Financial Services & Banking Ombudsman", "Banking", "N. Iyer", 48),
    ("Solid Waste & Sanitation Dept", "Sanitation", "K. Deshmukh", 24),
    ("Labor & Employment Welfare Dept", "Employment", "D. Joshi", 72),
    ("General Public Grievance Cell", "Other", "H. Gupta", 48),
]

# 45 realistic demo complaints with intentional repeat clusters & locations
DEMO_COMPLAINTS = [
    # --- WATER SUPPLY CLUSTER 1: Vijay Nagar Pipeline Leakage & Outage (7 complaints) ---
    ("GRV-DEMO-1001", "Aarav Mehta", "Water supply has stopped in Vijay Nagar", "Tap water supply has completely stopped in Vijay Nagar Sector B for the last 3 days with no prior notice.", "Municipal Water Board", "Water Supply", "Vijay Nagar", -28, "Resolved", 22.0),
    ("GRV-DEMO-1002", "Priya Nair", "Water is unavailable in Vijay Nagar", "No drinking water is available in Vijay Nagar Block C since yesterday morning. Residents are forced to buy tankers.", "Municipal Water Board", "Water Supply", "Vijay Nagar", -25, "Resolved", 26.0),
    ("GRV-DEMO-1003", "Rohan Kulkarni", "No water supply in our area Vijay Nagar", "There is no water supply in Vijay Nagar East for two days and the valve schedule is completely irregular.", "Municipal Water Board", "Water Supply", "Vijay Nagar", -21, "In Progress", 30.0),
    ("GRV-DEMO-1004", "Sneha Joshi", "Major water pipeline leakage near Vijay Nagar Square", "A main water pipeline burst near Vijay Nagar Square causing massive water leakage and low pressure in nearby homes.", "Municipal Water Board", "Water Supply", "Vijay Nagar", -18, "Under Review", 18.0),
    ("GRV-DEMO-1005", "Vikram Singh", "Broken water pipe leaking continuously in Vijay Nagar", "Broken distribution pipe is leaking clean water onto the street in Vijay Nagar Lane 4 for 4 days.", "Municipal Water Board", "Water Supply", "Vijay Nagar", -14, "Submitted", None),
    ("GRV-DEMO-1006", "Ananya Rao", "Contaminated muddy water from taps in Vijay Nagar", "Drinking water coming from taps in Vijay Nagar is muddy and smells of sewage after the recent pipe repair.", "Municipal Water Board", "Water Supply", "Vijay Nagar", -9, "Under Review", 14.0),
    ("GRV-DEMO-1007", "Karan Malhotra", "Irregular water supply schedule in Indrapuri", "Water is supplied at random midnight hours in Indrapuri for barely 20 minutes.", "Municipal Water Board", "Water Supply", "Indrapuri", -7, "Submitted", None),
    ("GRV-DEMO-1008", "Meera Iyer", "Water pipeline leakage in Indrapuri Sector A", "Underground water pipe leakage in Indrapuri Sector A has reduced tap pressure to zero.", "Municipal Water Board", "Water Supply", "Indrapuri", -4, "In Progress", 20.0),
    ("GRV-DEMO-1009", "Suresh Yadav", "No water supply in Saket Colony", "Water supply has been irregular and unavailable for 3 days in Saket Colony.", "Municipal Water Board", "Water Supply", "Saket Colony", -2, "Submitted", None),

    # --- ELECTRICITY CLUSTER: Rajendra Nagar Outages & Transformer Issues (8 complaints) ---
    ("GRV-DEMO-1010", "Deepak Verma", "Frequent power outages in Rajendra Nagar", "Unscheduled power outages lasting 4-5 hours every evening in Rajendra Nagar Phase 2.", "Power & Energy Distribution Dept", "Electricity", "Rajendra Nagar", -27, "Resolved", 16.0),
    ("GRV-DEMO-1011", "Neha Kapoor", "Repeated electricity blackouts in Rajendra Nagar", "Electricity feeder keeps tripping every night in Rajendra Nagar causing severe inconvenience.", "Power & Energy Distribution Dept", "Electricity", "Rajendra Nagar", -24, "Resolved", 19.0),
    ("GRV-DEMO-1012", "Amitabh Das", "Transformer sparking and voltage fluctuation in Rajendra Nagar", "The pole transformer near Rajendra Nagar Market is sparking with severe voltage fluctuation damaging appliances.", "Power & Energy Distribution Dept", "Electricity", "Rajendra Nagar", -19, "In Progress", 12.0),
    ("GRV-DEMO-1013", "Pooja Sharma", "High voltage fluctuation burning appliances in Rajendra Nagar", "Extreme voltage fluctuation in Rajendra Nagar Block A damaged our refrigerator and inverter.", "Power & Energy Distribution Dept", "Electricity", "Rajendra Nagar", -15, "Under Review", 21.0),
    ("GRV-DEMO-1014", "Rahul Tiwari", "Daily power cut and feeder tripping in Shastri Nagar", "Feeder tripping causes 3-hour power cuts daily in Shastri Nagar.", "Power & Energy Distribution Dept", "Electricity", "Shastri Nagar", -11, "Resolved", 15.0),
    ("GRV-DEMO-1015", "Kavita Menon", "Streetlights not working on MG Road", "Over 15 streetlights on MG Road have been dark for two weeks creating safety hazards.", "Power & Energy Distribution Dept", "Electricity", "MG Road", -8, "In Progress", 28.0),
    ("GRV-DEMO-1016", "Manish Gupta", "Streetlight outage near Station Road", "All streetlights near Station Road crossing are non-functional after 7 PM.", "Power & Energy Distribution Dept", "Electricity", "Station Road", -5, "Submitted", None),
    ("GRV-DEMO-1017", "Sunita Chawla", "Overloaded transformer tripping in Rajendra Nagar", "Transformer trips every time AC load increases in Rajendra Nagar.", "Power & Energy Distribution Dept", "Electricity", "Rajendra Nagar", -1, "Submitted", None),

    # --- HEALTHCARE CLUSTER: Medicine Stockouts & OPD Waiting Times (7 complaints) ---
    ("GRV-DEMO-1018", "Rameshwar Prasad", "Essential medicines unavailable at Civil Hospital pharmacy", "Insulin and blood pressure medicines are out of stock at Civil Hospital pharmacy for the past week.", "Public Health & Medical Services", "Healthcare", "Civil Lines", -26, "Resolved", 14.0),
    ("GRV-DEMO-1019", "Farida Begum", "Medicine stockout at Primary Health Center", "Basic antibiotics and pediatric medicines are unavailable at the Civil Lines Primary Health Center.", "Public Health & Medical Services", "Healthcare", "Civil Lines", -20, "In Progress", 18.0),
    ("GRV-DEMO-1020", "Gaurav Bansal", "Pharmacy out of stock for diabetes medicine", "Patients are turned away from Civil Hospital pharmacy due to medicine shortage.", "Public Health & Medical Services", "Healthcare", "Civil Lines", -13, "Under Review", 20.0),
    ("GRV-DEMO-1021", "Lakshmi Devi", "Long waiting queue and doctor absent in OPD", "Only one doctor was available in the morning OPD at District Hospital, causing a 3-hour waiting queue.", "Public Health & Medical Services", "Healthcare", "District Center", -16, "Resolved", 24.0),
    ("GRV-DEMO-1022", "Imran Khan", "Shortage of doctors in District Hospital OPD", "Severe doctor shortage in District Hospital general ward; patients wait for hours.", "Public Health & Medical Services", "Healthcare", "District Center", -10, "Under Review", 22.0),
    ("GRV-DEMO-1023", "Swati Deshpande", "Ambulance delayed by 50 minutes in emergency", "Emergency ambulance arrived 50 minutes late after calling helpline in Gandhi Nagar.", "Public Health & Medical Services", "Healthcare", "Gandhi Nagar", -6, "In Progress", 10.0),
    ("GRV-DEMO-1024", "Harishankar Patel", "Diagnostic lab X-ray machine not working", "X-ray diagnostic equipment at District Hospital has been out of order for 5 days.", "Public Health & Medical Services", "Healthcare", "District Center", -3, "Submitted", None),

    # --- EDUCATION CLUSTER: Scholarship Delays & Teacher Shortages (6 complaints) ---
    ("GRV-DEMO-1025", "Divya Choudhary", "Post-matric scholarship disbursement pending for 4 months", "Scholarship payment has been stuck at district verification on the portal for 4 months.", "Department of School & Higher Education", "Education", "University Area", -29, "Resolved", 42.0),
    ("GRV-DEMO-1026", "Nikhil Jain", "College scholarship payment delayed on portal", "Approved college scholarship stipend has not been disbursed for this semester.", "Department of School & Higher Education", "Education", "University Area", -22, "In Progress", 36.0),
    ("GRV-DEMO-1027", "Tanvi Kulkarni", "Scholarship verification pending since last quarter", "Student scholarship application shows pending verification with no update.", "Department of School & Higher Education", "Education", "University Area", -12, "Under Review", 40.0),
    ("GRV-DEMO-1028", "Prakash Mishra", "Shortage of science teachers in Govt High School", "No permanent physics or chemistry teacher in Government High School Ward 12 for 3 months.", "Department of School & Higher Education", "Education", "Ward 12", -17, "In Progress", 48.0),
    ("GRV-DEMO-1029", "Seema Verma", "Classroom roof leaking and broken benches in school", "School classroom roof leaks during rain and benches are damaged in Ward 12.", "Department of School & Higher Education", "Education", "Ward 12", -8, "Submitted", None),
    ("GRV-DEMO-1030", "Arjun Nair", "University exam result and marksheet delayed", "Final semester exam results and digital marksheets are delayed by 6 weeks.", "Department of School & Higher Education", "Education", "University Area", -4, "Submitted", None),

    # --- INFRASTRUCTURE CLUSTER: Potholes & Waterlogging (7 complaints) ---
    ("GRV-DEMO-1031", "Sanjay Bhatt", "Deep potholes on Ring Road causing accidents", "Multiple deep potholes on Ring Road near Sector 5 have caused two-wheeler accidents.", "Public Works & Urban Infrastructure", "Infrastructure", "Ring Road", -26, "Resolved", 32.0),
    ("GRV-DEMO-1032", "Komal Agarwal", "Damaged road full of potholes near Ring Road", "Asphalt on Ring Road has completely eroded leaving dangerous potholes.", "Public Works & Urban Infrastructure", "Infrastructure", "Ring Road", -19, "In Progress", 28.0),
    ("GRV-DEMO-1033", "Tarun Saxena", "Broken road surface after utility digging on MG Road", "Road was dug up for cable laying on MG Road and never resurfaced, leaving huge potholes.", "Public Works & Urban Infrastructure", "Infrastructure", "MG Road", -11, "Under Review", 30.0),
    ("GRV-DEMO-1034", "Nandini Bose", "Severe waterlogging due to clogged drainage in Civil Lines", "Stormwater drainage is clogged in Civil Lines causing knee-deep waterlogging after rain.", "Public Works & Urban Infrastructure", "Infrastructure", "Civil Lines", -15, "Resolved", 24.0),
    ("GRV-DEMO-1035", "Mohit Chauhan", "Overflowing stormwater drain and open manhole", "Clogged drain and uncovered manhole near Station Road pose serious danger.", "Public Works & Urban Infrastructure", "Infrastructure", "Station Road", -7, "In Progress", 18.0),
    ("GRV-DEMO-1036", "Rekha Pillai", "Waterlogging on Gandhi Nagar main street", "Blocked drainage outfall leads to frequent waterlogging in Gandhi Nagar.", "Public Works & Urban Infrastructure", "Infrastructure", "Gandhi Nagar", -3, "Submitted", None),
    ("GRV-DEMO-1037", "Vivek Oberoi", "Cracks observed on pedestrian footbridge", "Visible structural cracks on the pedestrian bridge near Station Road.", "Public Works & Urban Infrastructure", "Infrastructure", "Station Road", -2, "Under Review", 12.0),

    # --- SANITATION, TRANSPORTATION, BANKING, EMPLOYMENT (8 complaints) ---
    ("GRV-DEMO-1038", "Alok Nath", "Garbage collection van missing for 5 days in Saket Colony", "Door-to-door garbage collection has stopped in Saket Colony and bins are overflowing.", "Solid Waste & Sanitation Dept", "Sanitation", "Saket Colony", -20, "Resolved", 20.0),
    ("GRV-DEMO-1039", "Shalini Gupta", "Overflowing dustbins and garbage dumping in Saket Colony", "Trash bins in Saket Colony have not been cleared for a week causing foul smell.", "Solid Waste & Sanitation Dept", "Sanitation", "Saket Colony", -9, "In Progress", 16.0),
    ("GRV-DEMO-1040", "Devendra Kumar", "Mosquito breeding and stagnant drain water in Ward 12", "No fogging or drain cleaning in Ward 12 for a month; mosquito menace rising.", "Solid Waste & Sanitation Dept", "Sanitation", "Ward 12", -5, "Submitted", None),
    ("GRV-DEMO-1041", "Ritu Singhania", "City bus route 14 delayed every morning", "Morning commute buses on Route 14 are frequently cancelled or delayed by 40 minutes.", "Transport & Mobility Authority", "Transportation", "Ring Road", -14, "Resolved", 24.0),
    ("GRV-DEMO-1042", "Pankaj Tripathi", "Bus overcharging and faulty ticket machine on Route 14", "Conductors on Route 14 are issuing manual overcharged tickets.", "Transport & Mobility Authority", "Transportation", "Ring Road", -6, "Under Review", 20.0),
    ("GRV-DEMO-1043", "Uma Shankar", "Failed ATM transaction money deducted not refunded", "Rs 5000 deducted at MG Road ATM without cash dispensation; refund pending for 10 days.", "Financial Services & Banking Ombudsman", "Banking", "MG Road", -12, "Resolved", 36.0),
    ("GRV-DEMO-1044", "Bhavna Shah", "Pension account frozen due to KYC backlog", "Senior citizen pension account frozen at Civil Lines branch despite submitting KYC twice.", "Financial Services & Banking Ombudsman", "Banking", "Civil Lines", -4, "In Progress", 28.0),
    ("GRV-DEMO-1045", "Manoj Bajpai", "Contractual sanitation workers unpaid salary for 2 months", "Contractual staff wages and PF deposits have been delayed for 2 months.", "Labor & Employment Welfare Dept", "Employment", "District Center", -8, "Under Review", 44.0),
]


def seed_demo_data(reset_demo_only: bool = False):
    now = datetime.now()
    with get_db() as conn:
        cur = conn.cursor()

        if reset_demo_only:
            cur.execute("DELETE FROM Complaints WHERE is_demo = 1;")
            cur.execute("DELETE FROM Root_Cause_Analysis WHERE verification_status = 'Suspected Root Cause';")
            cur.execute("DELETE FROM Recommendations WHERE status = 'Pending';")
        else:
            cur.execute("SELECT COUNT(*) as cnt FROM Complaints;")
            if cur.fetchone()["cnt"] > 0:
                return

        # Seed departments
        for name, cat, head, sla in DEMO_DEPARTMENTS:
            cur.execute(
                "INSERT OR IGNORE INTO Departments (name, category, head_officer, avg_sla_hours) VALUES (?, ?, ?, ?);",
                (name, cat, head, sla)
            )

        # Seed admin user
        cur.execute(
            "INSERT OR IGNORE INTO Users (full_name, email, role, department, created_at) VALUES (?, ?, ?, ?, ?);",
            ("System Administrator", "admin@grievanceiq.gov", "admin", "Central Grievance Cell", now.isoformat())
        )

        # Insert demo complaints sequentially so similarity can be computed against earlier ones
        inserted_so_far = []
        for cid, fname, title, desc, dept, cat, loc, days_offset, status, resp_hrs in DEMO_COMPLAINTS:
            c_date = (now + timedelta(days=days_offset)).strftime("%Y-%m-%d")
            created_ts = (now + timedelta(days=days_offset)).isoformat()
            analysis = classify_complaint(title, desc, cat, dept)
            sim_result = detect_similar_complaints(
                title, desc, cat, dept, loc, inserted_so_far, threshold=0.30
            )
            similar_ids = [m["id"] for m in sim_result["matches"]]

            cur.execute("""
                INSERT OR REPLACE INTO Complaints (
                    id, full_name, title, description, department, category, location,
                    complaint_date, attachment_name, status, priority, sentiment,
                    main_issue, keywords, ai_category, ai_department,
                    is_repeat, similar_complaint_ids, max_similarity, is_demo,
                    response_hours, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?);
            """, (
                cid, fname, title, desc, dept, cat, loc,
                c_date, None, status, analysis["priority"], analysis["sentiment"],
                analysis["main_issue"], json.dumps(analysis["keywords"]),
                analysis["ai_category"], analysis["ai_department"],
                1 if sim_result["is_repeat_detected"] else 0,
                json.dumps(similar_ids),
                sim_result["max_similarity"],
                resp_hrs,
                created_ts, created_ts
            ))

            cur.execute("""
                INSERT INTO Complaint_Updates (complaint_id, previous_status, new_status, note, updated_by, updated_at)
                VALUES (?, ?, ?, ?, ?, ?);
            """, (cid, None, status, "Demo complaint record initialized", "System", created_ts))

            inserted_so_far.append({
                "id": cid,
                "title": title,
                "description": desc,
                "category": cat,
                "department": dept,
                "location": loc,
                "status": status,
                "complaint_date": c_date,
                "is_demo": 1
            })

    # Sync root-cause analysis and recommendations from full DB
    sync_intelligence_tables()


def sync_intelligence_tables():
    now_iso = datetime.now().isoformat()
    with get_db() as conn:
        cur = conn.cursor()
        cur.execute("SELECT * FROM Complaints;")
        rows = [dict(r) for r in cur.fetchall()]

        patterns = analyze_root_causes(rows)
        for p in patterns:
            cur.execute("SELECT verification_status, verified_by, verification_notes FROM Root_Cause_Analysis WHERE id = ?;", (p["id"],))
            existing = cur.fetchone()
            v_status = existing["verification_status"] if existing else "Suspected Root Cause"
            v_by = existing["verified_by"] if existing else None
            v_notes = existing["verification_notes"] if existing else None

            cur.execute("""
                INSERT OR REPLACE INTO Root_Cause_Analysis (
                    id, pattern_title, category, department, related_count,
                    affected_locations, related_complaint_ids, common_keywords,
                    suspected_cause, evidence_level, confidence_score,
                    recommended_investigation, verification_status, verified_by,
                    verification_notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """, (
                p["id"], p["pattern_title"], p["category"], p["department"],
                p["related_count"], json.dumps(p["affected_locations"]),
                json.dumps(p["related_complaint_ids"]), json.dumps(p["common_keywords"]),
                p["suspected_cause"], p["evidence_level"], p["confidence_score"],
                p["recommended_investigation"], v_status, v_by, v_notes,
                now_iso, now_iso
            ))

        recs = build_recommendations_for_patterns(patterns)
        for idx, rec in enumerate(recs):
            cur.execute("SELECT status, admin_notes, implemented_at, impact_assessment FROM Recommendations WHERE id = ?;", (rec["id"],))
            existing = cur.fetchone()
            if existing:
                status = existing["status"]
                notes = existing["admin_notes"]
                impl_at = existing["implemented_at"]
                impact = existing["impact_assessment"]
            else:
                # Seed 2 realistic implemented/approved demo recommendations so Impact Monitoring has live data
                if idx == 0:
                    status = "Implemented"
                    notes = "Approved by Municipal Commissioner; field survey initiated."
                    impl_at = (datetime.now() - timedelta(days=12)).isoformat()
                    impact = "Observed fewer new outages in Sector B over the past 10 days; continued monitoring underway."
                elif idx == 1:
                    status = "Approved"
                    notes = "Scheduled for substation load balancing this week."
                    impl_at = None
                    impact = None
                else:
                    status = "Pending"
                    notes = None
                    impl_at = None
                    impact = None

            cur.execute("""
                INSERT OR REPLACE INTO Recommendations (
                    id, root_cause_id, category, department, problem_summary,
                    suspected_cause, action_title, action_steps, priority,
                    status, admin_notes, implemented_at, impact_assessment,
                    created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """, (
                rec["id"], rec["root_cause_id"], rec["category"], rec["department"],
                rec["problem_summary"], rec["suspected_cause"], rec["action_title"],
                json.dumps(rec["action_steps"]), rec["priority"],
                status, notes, impl_at, impact, now_iso, now_iso
            ))

        # Seed one initial impact assessment if empty
        cur.execute("SELECT COUNT(*) as cnt FROM Impact_Assessments;")
        if cur.fetchone()["cnt"] == 0 and recs:
            cur.execute("""
                INSERT INTO Impact_Assessments (
                    recommendation_id, category, department, assessment_note,
                    observed_outcome, assessed_by, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?);
            """, (
                recs[0]["id"], recs[0]["category"], recs[0]["department"],
                "Initial 12-day post-action observation: repeat water complaints in Vijay Nagar declined in the most recent week, though pipeline leakage repairs are still ongoing.",
                "Observed Reduction (Needs Continued Monitoring)",
                "Admin",
                (datetime.now() - timedelta(days=2)).isoformat()
            ))
