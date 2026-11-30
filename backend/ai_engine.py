import math
import re
from collections import Counter
from typing import List, Dict, Any, Optional, Tuple

try:
    import numpy as np
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    SKLEARN_AVAILABLE = True
except (ImportError, OSError):
    SKLEARN_AVAILABLE = False

    class TfidfVectorizer:
        """Pure-Python TF-IDF vectorizer fallback when scipy/sklearn DLLs are blocked by OS policy."""
        def __init__(self, ngram_range=(1, 1), min_df=1, stop_words=None):
            self.ngram_range = ngram_range
            self.min_df = min_df
            self.vocab: Dict[str, int] = {}
            self.idf: List[float] = []

        def _ngrams(self, text: str) -> List[str]:
            tokens = text.split()
            grams = []
            lo, hi = self.ngram_range
            for n in range(lo, hi + 1):
                for i in range(len(tokens) - n + 1):
                    grams.append(" ".join(tokens[i:i + n]))
            return grams

        def fit_transform(self, docs: List[str]) -> List[Dict[int, float]]:
            doc_grams = [self._ngrams(d) for d in docs]
            df = Counter()
            for grams in doc_grams:
                for g in set(grams):
                    df[g] += 1
            terms = [g for g, c in df.items() if c >= self.min_df]
            self.vocab = {g: i for i, g in enumerate(terms)}
            n_docs = len(docs)
            self.idf = [math.log((1 + n_docs) / (1 + df[g])) + 1.0 for g in terms]

            vectors = []
            for grams in doc_grams:
                tf = Counter(grams)
                vec = {}
                norm_sq = 0.0
                for g, count in tf.items():
                    if g in self.vocab:
                        idx = self.vocab[g]
                        val = count * self.idf[idx]
                        vec[idx] = val
                        norm_sq += val * val
                norm = math.sqrt(norm_sq) or 1.0
                for idx in vec:
                    vec[idx] /= norm
                vectors.append(vec)
            return vectors

    def cosine_similarity(mat_a, mat_b=None):
        if mat_b is None:
            mat_b = mat_a
        rows = []
        for va in mat_a:
            row = []
            for vb in mat_b:
                if len(va) > len(vb):
                    va_s, vb_s = vb, va
                else:
                    va_s, vb_s = va, vb
                dot = sum(val * vb_s.get(idx, 0.0) for idx, val in va_s.items())
                row.append(dot)
            rows.append(row)
        return _SimMatrix(rows)

    class _SimMatrix:
        def __init__(self, data):
            self.data = data

        def __getitem__(self, item):
            return self.data[item]

        def flatten(self):
            return [x for row in self.data for x in row]

STOPWORDS = {
    "the", "is", "in", "at", "of", "and", "a", "to", "for", "on", "with", "our",
    "this", "that", "it", "has", "have", "had", "been", "are", "was", "were",
    "we", "they", "my", "no", "not", "from", "by", "as", "an", "be", "or",
    "there", "here", "very", "since", "last", "many", "area", "please", "kindly",
    "facing", "issue", "problem", "complaint", "days", "week", "weeks", "month"
}

CATEGORIES = [
    "Water Supply",
    "Electricity",
    "Healthcare",
    "Education",
    "Transportation",
    "Infrastructure",
    "Banking",
    "Sanitation",
    "Employment",
    "Other"
]

CLASSIFICATION_RULES: Dict[str, Dict[str, Any]] = {
    "Water Supply": {
        "department": "Municipal Water Board",
        "keywords": [
            "water", "pipeline", "pipe", "leakage", "leak", "tap", "supply",
            "borewell", "drinking", "contaminated", "sewage", "pressure", "tanker",
            "valve", "drain", "pump", "shortage"
        ],
        "patterns": {
            "Pipeline Leakage & Burst": ["leak", "leakage", "burst", "broken pipe", "pipeline", "seepage"],
            "Irregular / Stopped Water Supply": ["stopped", "unavailable", "no water", "irregular", "schedule", "timing", "shortage", "dry"],
            "Water Contamination & Pressure": ["dirty", "contaminated", "smell", "muddy", "low pressure", "pressure"]
        },
        "suspected_causes": {
            "Pipeline Leakage & Burst": "Suspected aging distribution pipelines or excavation damage causing recurring leaks.",
            "Irregular / Stopped Water Supply": "Suspected valve scheduling failures, pump station maintenance delays, or peak-hour distribution imbalance.",
            "Water Contamination & Pressure": "Suspected cross-contamination with drainage lines or corroded main supply joints."
        },
        "investigations": {
            "Pipeline Leakage & Burst": "Conduct pressure-drop testing and physical pipeline inspection along affected streets.",
            "Irregular / Stopped Water Supply": "Audit pumping station logs, valve operation schedules, and maintenance tickets.",
            "Water Contamination & Pressure": "Run water quality lab sampling and inspect nearby sewer/water line intersections."
        },
        "recommendations": {
            "Pipeline Leakage & Burst": (
                "Preventive Pipeline Integrity Inspection & Valve Replacement",
                [
                    "Schedule acoustic leak-detection surveys in high-frequency complaint zones.",
                    "Prioritize replacement of corroded pipe segments in affected wards.",
                    "Establish a 24-hour rapid-response plumbing maintenance roster.",
                    "Monitor post-repair repeat complaint rates over the next 30 days."
                ]
            ),
            "Irregular / Stopped Water Supply": (
                "Standardize Supply Scheduling & Pump Maintenance Audits",
                [
                    "Publish and enforce fixed ward-wise water release timetables.",
                    "Review preventive maintenance logs for booster pump stations.",
                    "Deploy automated pressure sensors at key distribution junctions.",
                    "Dispatch emergency water tankers to locations with >48h outage."
                ]
            ),
            "Water Contamination & Pressure": (
                "Water Quality Testing & Cross-Connection Isolation",
                [
                    "Conduct immediate chlorine and microbial testing in affected localities.",
                    "Inspect joints where drinking water lines run near storm/sewage drains.",
                    "Flush local distribution mains and notify residents of test outcomes.",
                    "Track follow-up health and water-quality complaints."
                ]
            )
        }
    },
    "Electricity": {
        "department": "Power & Energy Distribution Dept",
        "keywords": [
            "electricity", "power", "outage", "blackout", "voltage", "transformer",
            "meter", "wire", "pole", "streetlight", "current", "tripping", "feeder",
            "load shedding", "bill", "sparking"
        ],
        "patterns": {
            "Frequent Power Outages & Feeder Tripping": ["outage", "blackout", "cut", "tripping", "load shedding", "no power", "hours"],
            "Transformer & Voltage Fluctuation": ["transformer", "voltage", "fluctuation", "sparking", "burn", "overload"],
            "Streetlight & Billing Faults": ["streetlight", "street light", "dark", "meter", "billing", "pole"]
        },
        "suspected_causes": {
            "Frequent Power Outages & Feeder Tripping": "Suspected overloaded local feeders or deferred preventive substation maintenance.",
            "Transformer & Voltage Fluctuation": "Suspected undersized transformers experiencing peak load stress or loose phase connections.",
            "Streetlight & Billing Faults": "Suspected timer/relay failures on public lighting circuits or faulty smart-meter calibration."
        },
        "investigations": {
            "Frequent Power Outages & Feeder Tripping": "Inspect feeder trip logs and load-balancing metrics at the area substation.",
            "Transformer & Voltage Fluctuation": "Perform thermal imaging and load-capacity audit on neighborhood transformers.",
            "Streetlight & Billing Faults": "Audit street-lighting relay circuits and verify meter-reading batch logs."
        },
        "recommendations": {
            "Frequent Power Outages & Feeder Tripping": (
                "Feeder Load Rebalancing & Substation Preventive Maintenance",
                [
                    "Audit peak-load feeder tripping logs across recurring wards.",
                    "Schedule preventive maintenance on switchgear and overhead lines.",
                    "Rebalance phase loads before peak evening demand hours.",
                    "Track outage frequency and restoration response times weekly."
                ]
            ),
            "Transformer & Voltage Fluctuation": (
                "Transformer Capacity Upgrade & Thermal Inspection",
                [
                    "Conduct thermal scanning of transformers in high-complaint zones.",
                    "Upgrade overloaded distribution transformers and replace worn bushings.",
                    "Install voltage stabilizers/regulators on vulnerable feeders.",
                    "Verify voltage stability post-intervention."
                ]
            ),
            "Streetlight & Billing Faults": (
                "Automated Streetlight Audit & Meter Calibration Drive",
                [
                    "Inspect faulty streetlight timers and damaged pole cabling.",
                    "Run automated anomaly checks on disputed electricity bills.",
                    "Create a dedicated fast-track queue for meter replacement.",
                    "Monitor repeat complaints in dark/unlit corridors."
                ]
            )
        }
    },
    "Healthcare": {
        "department": "Public Health & Medical Services",
        "keywords": [
            "hospital", "clinic", "doctor", "medicine", "ambulance", "health",
            "emergency", "nurse", "ward", "bed", "pharmacy", "diagnostic", "vaccine",
            "treatment", "patient", "waiting"
        ],
        "patterns": {
            "Medicine & Stockout Shortages": ["medicine", "pharmacy", "stock", "drug", "insulin", "vaccine", "unavailable"],
            "Doctor Availability & Long Waiting Times": ["doctor", "nurse", "staff", "waiting", "queue", "absent", "shortage"],
            "Emergency & Diagnostic Delays": ["ambulance", "emergency", "lab", "test", "bed", "equipment", "delay"]
        },
        "suspected_causes": {
            "Medicine & Stockout Shortages": "Suspected inventory replenishment lag or supply-chain forecasting gaps at primary health centers.",
            "Doctor Availability & Long Waiting Times": "Suspected shift-rostering gaps or high patient-to-doctor ratio during morning OPD hours.",
            "Emergency & Diagnostic Delays": "Suspected ambulance dispatch bottlenecks or unserviced diagnostic equipment."
        },
        "investigations": {
            "Medicine & Stockout Shortages": "Audit pharmacy inventory logs and central medical store dispatch timelines.",
            "Doctor Availability & Long Waiting Times": "Review OPD attendance rosters and peak-hour patient inflow records.",
            "Emergency & Diagnostic Delays": "Inspect ambulance GPS dispatch logs and lab equipment maintenance contracts."
        },
        "recommendations": {
            "Medicine & Stockout Shortages": (
                "Automated Essential Medicine Reorder Thresholds",
                [
                    "Set minimum buffer-stock alerts in public clinic pharmacies.",
                    "Audit central medical depot delivery delays to peripheral centers.",
                    "Publish weekly essential medicine availability dashboards.",
                    "Monitor repeat stockout complaints across affected clinics."
                ]
            ),
            "Doctor Availability & Long Waiting Times": (
                "OPD Shift Optimization & Triage Queue Management",
                [
                    "Review doctor attendance and duty-roster compliance.",
                    "Deploy token-based triage to reduce peak-hour OPD congestion.",
                    "Reallocate visiting specialists to high-volume clinics.",
                    "Track average patient wait times and repeat grievances."
                ]
            ),
            "Emergency & Diagnostic Delays": (
                "Ambulance Dispatch SLA & Diagnostic Equipment Uptime Review",
                [
                    "Audit emergency response times and ambulance fleet readiness.",
                    "Enforce preventive maintenance SLAs for X-ray and lab analyzers.",
                    "Establish backup diagnostic tie-ups during equipment downtime.",
                    "Monitor repeat emergency-delay complaints."
                ]
            )
        }
    },
    "Education": {
        "department": "Department of School & Higher Education",
        "keywords": [
            "school", "college", "teacher", "classroom", "scholarship", "exam",
            "books", "uniform", "hostel", "tuition", "student", "faculty", "lab",
            "bus", "admission", "results"
        ],
        "patterns": {
            "Scholarship & Fee Disbursement Delays": ["scholarship", "stipend", "fee", "disbursement", "pending", "portal", "payment"],
            "Teacher Shortage & Classroom Infrastructure": ["teacher", "faculty", "classroom", "roof", "bench", "toilet", "absent"],
            "Exam & Result Processing Delays": ["exam", "result", "marksheet", "certificate", "admission", "portal"]
        },
        "suspected_causes": {
            "Scholarship & Fee Disbursement Delays": "Suspected verification bottlenecks between institution portals and treasury disbursement.",
            "Teacher Shortage & Classroom Infrastructure": "Suspected delayed faculty recruitment/transfers or deferred school building maintenance.",
            "Exam & Result Processing Delays": "Suspected manual evaluation backlogs or portal synchronization errors."
        },
        "investigations": {
            "Scholarship & Fee Disbursement Delays": "Trace pending scholarship batches at district verification and treasury stages.",
            "Teacher Shortage & Classroom Infrastructure": "Audit school-wise teacher-student ratios and facility inspection reports.",
            "Exam & Result Processing Delays": "Review examination board processing timelines and portal error logs."
        },
        "recommendations": {
            "Scholarship & Fee Disbursement Delays": (
                "Streamline Scholarship Verification & Batch Disbursement",
                [
                    "Identify stuck verification queues at district nodal offices.",
                    "Introduce automated SMS/portal status tracking for applicants.",
                    "Set a 15-day SLA for institutional document verification.",
                    "Monitor repeat scholarship delay complaints monthly."
                ]
            ),
            "Teacher Shortage & Classroom Infrastructure": (
                "Targeted Faculty Deployment & School Facility Audits",
                [
                    "Prioritize guest/substitute teacher placement in understaffed schools.",
                    "Inspect and repair unsafe classrooms, roofs, and sanitation blocks.",
                    "Allocate emergency maintenance grants to flagged schools.",
                    "Track attendance and repeat infrastructure complaints."
                ]
            ),
            "Exam & Result Processing Delays": (
                "Digital Evaluation Workflow & Helpdesk Escalation",
                [
                    "Audit evaluation center backlogs and portal error tickets.",
                    "Provide an online grievance window for marksheet corrections.",
                    "Publish clear result release calendars.",
                    "Monitor post-release correction complaints."
                ]
            )
        }
    },
    "Infrastructure": {
        "department": "Public Works & Urban Infrastructure",
        "keywords": [
            "road", "pothole", "bridge", "footpath", "flyover", "construction",
            "drainage", "street", "asphalt", "culvert", "building", "collapse",
            "crack", "waterlogging", "traffic signal"
        ],
        "patterns": {
            "Road Potholes & Surface Damage": ["pothole", "road", "broken", "asphalt", "damaged", "accident", "crater"],
            "Stormwater Drainage & Waterlogging": ["drainage", "waterlogging", "flood", "clogged", "manhole", "overflow"],
            "Public Structure & Bridge Safety": ["bridge", "flyover", "wall", "crack", "building", "unsafe", "collapse"]
        },
        "suspected_causes": {
            "Road Potholes & Surface Damage": "Suspected substandard resurfacing materials or uncoordinated utility trenching without restoration.",
            "Stormwater Drainage & Waterlogging": "Suspected pre-monsoon desilting gaps or blocked storm-drain outfalls.",
            "Public Structure & Bridge Safety": "Suspected structural wear or delayed civil safety inspections."
        },
        "investigations": {
            "Road Potholes & Surface Damage": "Inspect contractor quality-assurance logs and recent utility-digging permits.",
            "Stormwater Drainage & Waterlogging": "Survey silt accumulation and outfall blockages in waterlogged corridors.",
            "Public Structure & Bridge Safety": "Commission structural engineering inspection for reported cracks/defects."
        },
        "recommendations": {
            "Road Potholes & Surface Damage": (
                "Contractor Quality Audits & Rapid Pothole Patching",
                [
                    "Enforce defect-liability clauses on recently paved road contractors.",
                    "Require immediate road restoration deposits for utility trenching.",
                    "Deploy mobile patching units to high-complaint arterial roads.",
                    "Track repeat road-damage complaints by ward."
                ]
            ),
            "Stormwater Drainage & Waterlogging": (
                "Scheduled Drain Desilting & Outfall Clearance",
                [
                    "Complete ward-wise desilting audits before peak rainfall periods.",
                    "Install protective grates on open manholes and storm inlets.",
                    "Clear encroached or blocked drainage outfalls.",
                    "Monitor waterlogging complaints after heavy rain events."
                ]
            ),
            "Public Structure & Bridge Safety": (
                "Mandatory Structural Safety Audits",
                [
                    "Conduct immediate load and crack assessments on flagged structures.",
                    "Restrict heavy vehicle movement if structural risk is observed.",
                    "Publish inspection outcomes and repair timelines.",
                    "Monitor related safety grievances."
                ]
            )
        }
    },
    "Transportation": {
        "department": "Transport & Mobility Authority",
        "keywords": [
            "bus", "metro", "train", "auto", "fare", "route", "ticket", "stop",
            "driver", "conductor", "traffic", "signal", "parking", "commute", "schedule"
        ],
        "patterns": {
            "Public Transit Delays & Route Gaps": ["bus", "route", "delay", "frequency", "cancelled", "stop", "commute"],
            "Overcharging & Ticketing Issues": ["fare", "overcharging", "ticket", "pass", "refund", "conductor"]
        },
        "suspected_causes": {
            "Public Transit Delays & Route Gaps": "Suspected fleet maintenance downtime or unoptimized peak-hour route scheduling.",
            "Overcharging & Ticketing Issues": "Suspected fare-chart enforcement gaps or ticketing machine glitches."
        },
        "investigations": {
            "Public Transit Delays & Route Gaps": "Review depot fleet-availability logs and GPS trip-adherence metrics.",
            "Overcharging & Ticketing Issues": "Audit e-ticketing logs and conduct surprise fare-compliance checks."
        },
        "recommendations": {
            "Public Transit Delays & Route Gaps": (
                "Peak-Hour Fleet Reallocation & GPS Schedule Adherence",
                [
                    "Reallocate buses to high-demand commuter corridors during peak hours.",
                    "Audit depot maintenance turnaround times.",
                    "Publish live transit arrival feeds at major stops.",
                    "Monitor repeat route-delay complaints."
                ]
            ),
            "Overcharging & Ticketing Issues": (
                "Digital Fare Enforcement & Rapid Refund Desk",
                [
                    "Mandate visible QR/digital fare charts in public transit vehicles.",
                    "Resolve ticketing machine sync errors.",
                    "Track repeat overcharging complaints by route."
                ]
            )
        }
    },
    "Banking": {
        "department": "Financial Services & Banking Ombudsman",
        "keywords": [
            "bank", "atm", "upi", "transaction", "account", "loan", "fraud",
            "deducted", "kyc", "pension", "branch", "card", "cheque", "interest"
        ],
        "patterns": {
            "Failed Transactions & ATM Cashouts": ["atm", "upi", "transaction", "deducted", "failed", "refund"],
            "KYC & Pension/Account Access Delays": ["kyc", "pension", "account", "branch", "frozen", "loan"]
        },
        "suspected_causes": {
            "Failed Transactions & ATM Cashouts": "Suspected settlement reconciliation delays or ATM cash-replenishment vendor lags.",
            "KYC & Pension/Account Access Delays": "Suspected branch staff backlog or mismatched biometric/document verification."
        },
        "investigations": {
            "Failed Transactions & ATM Cashouts": "Review payment gateway settlement logs and ATM uptime reports.",
            "KYC & Pension/Account Access Delays": "Audit branch KYC turnaround times and pension-disbursement queues."
        },
        "recommendations": {
            "Failed Transactions & ATM Cashouts": (
                "Automated T+1 Reversal Tracking & ATM Uptime SLA",
                [
                    "Enforce automated reversal alerts for failed ATM/UPI debits.",
                    "Audit cash-loading vendor SLAs for frequently empty ATMs.",
                    "Monitor repeat transaction-failure complaints."
                ]
            ),
            "KYC & Pension/Account Access Delays": (
                "Dedicated Senior Citizen & KYC Fast-Track Camps",
                [
                    "Organize weekly KYC resolution camps at high-backlog branches.",
                    "Prioritize pension-linked account unblocking within 48 hours.",
                    "Track branch-level repeat complaints."
                ]
            )
        }
    },
    "Sanitation": {
        "department": "Solid Waste & Sanitation Dept",
        "keywords": [
            "garbage", "waste", "trash", "dustbin", "sweeping", "cleaning",
            "sanitation", "drain", "smell", "odor", "dumping", "mosquito", "collection"
        ],
        "patterns": {
            "Missed Garbage Collection & Overflow": ["garbage", "collection", "waste", "dustbin", "overflow", "van", "dumping"],
            "Drain Cleaning & Vector Hazard": ["mosquito", "smell", "stagnant", "sweeping", "fogging", "dirty"]
        },
        "suspected_causes": {
            "Missed Garbage Collection & Overflow": "Suspected collection vehicle route skips or insufficient bin capacity in dense wards.",
            "Drain Cleaning & Vector Hazard": "Suspected irregular street-sweeping schedules and missed anti-larval fogging."
        },
        "investigations": {
            "Missed Garbage Collection & Overflow": "Check GPS route logs of waste-collection vehicles in affected wards.",
            "Drain Cleaning & Vector Hazard": "Inspect ward sanitation attendance and fogging schedules."
        },
        "recommendations": {
            "Missed Garbage Collection & Overflow": (
                "GPS-Tracked Collection Routes & High-Capacity Bins",
                [
                    "Verify daily GPS route completion for waste-collection trucks.",
                    "Add secondary collection bins at recurring overflow hotspots.",
                    "Set up rapid clearance teams for illegal dumping spots.",
                    "Monitor repeat sanitation complaints by ward."
                ]
            ),
            "Drain Cleaning & Vector Hazard": (
                "Scheduled Fogging & Ward Sanitation Audits",
                [
                    "Deploy weekly anti-larval fogging in stagnant-water zones.",
                    "Enforce morning street-sweeping attendance checklists.",
                    "Track vector-hazard complaints over 30 days."
                ]
            )
        }
    },
    "Employment": {
        "department": "Labor & Employment Welfare Dept",
        "keywords": [
            "salary", "wage", "job", "employment", "pf", "provident", "epf",
            "contract", "unpaid", "labor", "allowance", "pension", "recruitment"
        ],
        "patterns": {
            "Unpaid Wages & PF Delays": ["salary", "wage", "unpaid", "pf", "epf", "allowance", "delayed"],
            "Recruitment & Portal Issues": ["recruitment", "job", "portal", "application", "interview"]
        },
        "suspected_causes": {
            "Unpaid Wages & PF Delays": "Suspected contractor billing disputes or delayed statutory PF filings.",
            "Recruitment & Portal Issues": "Suspected portal validation errors or delayed recruitment board notifications."
        },
        "investigations": {
            "Unpaid Wages & PF Delays": "Audit contractor payroll registers and EPF remittance receipts.",
            "Recruitment & Portal Issues": "Review recruitment portal error logs and application status queues."
        },
        "recommendations": {
            "Unpaid Wages & PF Delays": (
                "Mandatory Payroll Compliance Audits for Contractors",
                [
                    "Require verified wage & PF payment proofs before releasing contractor invoices.",
                    "Set up a fast-track labor conciliation desk.",
                    "Monitor repeat wage-delay complaints."
                ]
            ),
            "Recruitment & Portal Issues": (
                "Portal Stability & Transparent Status Updates",
                [
                    "Publish clear recruitment stage timelines on the portal.",
                    "Resolve technical validation bugs reported by applicants.",
                    "Track repeat portal complaints."
                ]
            )
        }
    },
    "Other": {
        "department": "General Public Grievance Cell",
        "keywords": ["noise", "nuisance", "encroachment", "park", "certificate", "document", "general"],
        "patterns": {
            "Civic & Administrative Delays": ["certificate", "document", "delay", "noise", "park", "encroachment"]
        },
        "suspected_causes": {
            "Civic & Administrative Delays": "Suspected inter-departmental routing delays or unclear ownership for miscellaneous civic issues."
        },
        "investigations": {
            "Civic & Administrative Delays": "Review routing logs and assign clear departmental ownership."
        },
        "recommendations": {
            "Civic & Administrative Delays": (
                "Standardize Cross-Department Grievance Routing",
                [
                    "Define clear SLA ownership for miscellaneous civic complaints.",
                    "Audit tickets reassigned more than twice.",
                    "Monitor resolution times across general grievances."
                ]
            )
        }
    }
}

CRITICAL_KEYWORDS = {
    "emergency", "life", "collapse", "fire", "contaminated", "sewage", "flooding",
    "accident", "sparking", "ambulance", "critical", "hospital", "outbreak", "unsafe"
}
HIGH_KEYWORDS = {
    "stopped", "no water", "no power", "blackout", "leakage", "burst", "broken",
    "shortage", "unpaid", "unavailable", "damaged", "delay", "days", "week", "weeks",
    "overflow", "pothole", "failed", "deducted"
}
LOW_KEYWORDS = {"suggestion", "request", "inquiry", "minor", "feedback", "information"}

URGENT_NEGATIVE_WORDS = {
    "emergency", "urgent", "critical", "worst", "horrible", "suffering", "dangerous",
    "collapse", "contaminated", "unbearable", "days", "weeks", "fed up", "pathetic"
}
NEGATIVE_WORDS = {
    "stopped", "broken", "failed", "delay", "delayed", "no", "not", "missing",
    "unavailable", "shortage", "dirty", "damaged", "poor", "problem", "issue",
    "complaint", "unpaid", "leak", "leakage", "overflow", "outage"
}


def preprocess_text(text: str) -> str:
    if not text:
        return ""
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    tokens = [t for t in text.split() if t not in STOPWORDS and len(t) > 1]
    return " ".join(tokens)


def extract_keywords(title: str, description: str, top_n: int = 6) -> List[str]:
    combined = preprocess_text(f"{title} {description}")
    if not combined:
        return []
    tokens = combined.split()
    counts = Counter(tokens)
    # Prefer domain keywords if present
    all_domain_kw = set()
    for cfg in CLASSIFICATION_RULES.values():
        all_domain_kw.update(cfg["keywords"])
    scored = sorted(
        counts.items(),
        key=lambda kv: (kv[0] in all_domain_kw, kv[1], len(kv[0])),
        reverse=True
    )
    return [w for w, _ in scored[:top_n]]


def classify_complaint(
    title: str,
    description: str,
    user_category: Optional[str] = None,
    user_department: Optional[str] = None
) -> Dict[str, Any]:
    raw_text = f"{title} {description}".lower()
    tokens = set(re.findall(r"[a-z0-9]+", raw_text))

    # Score each category
    scores: Dict[str, int] = {}
    matched_kw_by_cat: Dict[str, List[str]] = {}
    for cat, cfg in CLASSIFICATION_RULES.items():
        if cat == "Other":
            continue
        matched = []
        score = 0
        for kw in cfg["keywords"]:
            if " " in kw:
                if kw in raw_text:
                    score += 2
                    matched.append(kw)
            else:
                if kw in tokens or kw in raw_text:
                    score += 1
                    matched.append(kw)
        if score > 0:
            scores[cat] = score
            matched_kw_by_cat[cat] = matched

    if scores:
        ai_category = max(scores, key=lambda c: scores[c])
    else:
        ai_category = user_category if user_category in CATEGORIES else "Other"

    ai_department = CLASSIFICATION_RULES.get(ai_category, CLASSIFICATION_RULES["Other"])["department"]

    # Determine main issue from pattern rules without inventing facts
    main_issue = "Undetermined / General Grievance"
    cat_patterns = CLASSIFICATION_RULES.get(ai_category, {}).get("patterns", {})
    best_pattern = None
    best_pattern_hits = 0
    for pat_name, pat_kws in cat_patterns.items():
        hits = sum(1 for k in pat_kws if k in raw_text)
        if hits > best_pattern_hits:
            best_pattern_hits = hits
            best_pattern = pat_name
    if best_pattern:
        main_issue = best_pattern
    elif matched_kw_by_cat.get(ai_category):
        main_issue = f"{ai_category}: {', '.join(matched_kw_by_cat[ai_category][:3]).title()}"

    # Priority based on configurable rules
    if any(k in raw_text for k in CRITICAL_KEYWORDS):
        priority = "Critical"
    elif any(k in raw_text for k in HIGH_KEYWORDS):
        priority = "High"
    elif any(k in raw_text for k in LOW_KEYWORDS):
        priority = "Low"
    else:
        priority = "Medium"

    # Sentiment
    if any(w in raw_text for w in URGENT_NEGATIVE_WORDS):
        sentiment = "Urgent / Negative"
    elif any(w in raw_text for w in NEGATIVE_WORDS):
        sentiment = "Negative"
    else:
        sentiment = "Neutral"

    keywords = extract_keywords(title, description)

    final_category = user_category if (user_category and user_category in CATEGORIES) else ai_category
    final_department = user_department if (user_department and user_department.strip()) else ai_department

    return {
        "ai_category": ai_category,
        "ai_department": ai_department,
        "final_category": final_category,
        "final_department": final_department,
        "main_issue": main_issue,
        "keywords": keywords,
        "priority": priority,
        "sentiment": sentiment,
        "classification_confidence": round(min(0.95, 0.55 + 0.08 * scores.get(ai_category, 0)), 2) if scores else 0.40
    }


def detect_similar_complaints(
    target_title: str,
    target_description: str,
    target_category: str,
    target_department: str,
    target_location: str,
    existing_complaints: List[Dict[str, Any]],
    threshold: float = 0.30,
    exclude_id: Optional[str] = None
) -> Dict[str, Any]:
    candidates = [c for c in existing_complaints if c["id"] != exclude_id]
    if not candidates:
        return {
            "is_repeat_detected": False,
            "similar_count": 0,
            "max_similarity": 0.0,
            "matches": [],
            "threshold": threshold,
            "disclaimer": "Similarity does not automatically prove the complaints share the exact same underlying root cause."
        }

    target_doc = preprocess_text(f"{target_title} {target_description}")
    corpus_docs = [preprocess_text(f"{c['title']} {c['description']}") for c in candidates]

    if not target_doc.strip():
        return {
            "is_repeat_detected": False,
            "similar_count": 0,
            "max_similarity": 0.0,
            "matches": [],
            "threshold": threshold,
            "disclaimer": "Similarity does not automatically prove the complaints share the exact same underlying root cause."
        }

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
    try:
        tfidf_matrix = vectorizer.fit_transform([target_doc] + corpus_docs)
    except ValueError:
        return {
            "is_repeat_detected": False,
            "similar_count": 0,
            "max_similarity": 0.0,
            "matches": [],
            "threshold": threshold,
            "disclaimer": "Similarity does not automatically prove the complaints share the exact same underlying root cause."
        }

    sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()

    matches = []
    target_loc_norm = (target_location or "").strip().lower()
    target_cat_norm = (target_category or "").strip().lower()
    target_dept_norm = (target_department or "").strip().lower()

    for idx, c in enumerate(candidates):
        text_sim = float(sims[idx])
        same_cat = (c.get("category") or "").strip().lower() == target_cat_norm
        same_dept = (c.get("department") or "").strip().lower() == target_dept_norm
        c_loc = (c.get("location") or "").strip().lower()
        same_loc = bool(target_loc_norm and c_loc and (target_loc_norm == c_loc or target_loc_norm in c_loc or c_loc in target_loc_norm))

        # Contextual combined score: text similarity + small metadata alignment
        bonus = (0.06 if same_cat else 0.0) + (0.04 if same_dept else 0.0) + (0.10 if same_loc else 0.0)
        combined_score = min(0.99, text_sim + (bonus if text_sim >= 0.15 else 0.0))

        if combined_score >= threshold or text_sim >= threshold:
            matches.append({
                "id": c["id"],
                "title": c["title"],
                "category": c["category"],
                "department": c["department"],
                "location": c["location"],
                "status": c["status"],
                "complaint_date": c["complaint_date"],
                "is_demo": bool(c.get("is_demo", 0)),
                "text_similarity": round(text_sim, 3),
                "similarity_score": round(combined_score, 3),
                "same_category": same_cat,
                "same_department": same_dept,
                "same_location": same_loc
            })

    matches.sort(key=lambda m: m["similarity_score"], reverse=True)
    max_sim = matches[0]["similarity_score"] if matches else 0.0

    return {
        "is_repeat_detected": len(matches) > 0,
        "similar_count": len(matches),
        "max_similarity": round(max_sim, 3),
        "matches": matches[:10],
        "threshold": threshold,
        "disclaimer": "Similarity does not automatically prove the complaints share the exact same underlying root cause."
    }


def analyze_root_causes(complaints: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Groups complaints into recurring pattern clusters by category + sub-pattern,
    extracts common keywords, affected locations, and computes TF-IDF intra-cluster cohesion.
    Labels all newly detected patterns as 'Suspected Root Cause'.
    """
    if not complaints:
        return []

    clusters: Dict[Tuple[str, str], List[Dict[str, Any]]] = {}
    for c in complaints:
        cat = c.get("category") or "Other"
        text = f"{c.get('title', '')} {c.get('description', '')}".lower()
        cat_patterns = CLASSIFICATION_RULES.get(cat, {}).get("patterns", {})

        best_pat = None
        best_hits = 0
        for pat_name, pat_kws in cat_patterns.items():
            hits = sum(1 for k in pat_kws if k in text)
            if hits > best_hits:
                best_hits = hits
                best_pat = pat_name

        if not best_pat:
            best_pat = c.get("main_issue") or f"{cat} Recurring Issues"

        clusters.setdefault((cat, best_pat), []).append(c)

    reports = []
    for (cat, pat_name), group in clusters.items():
        if len(group) < 2:
            continue

        # Compute common keywords across cluster
        word_counts = Counter()
        docs = []
        for c in group:
            prep = preprocess_text(f"{c['title']} {c['description']}")
            docs.append(prep)
            word_counts.update(prep.split())
        common_kws = [w for w, _ in word_counts.most_common(6)]

        # Compute intra-cluster TF-IDF cohesion
        cohesion = 0.55
        try:
            vec = TfidfVectorizer(min_df=1)
            mat = vec.fit_transform([d if d else "empty" for d in docs])
            sim_mat = cosine_similarity(mat)
            n = len(group)
            if n > 1:
                upper = [sim_mat[i][j] for i in range(n) for j in range(i + 1, n)]
                avg_sim = (sum(upper) / len(upper)) if upper else 0.3
                cohesion = min(0.93, round(0.45 + avg_sim * 0.65 + min(0.15, n * 0.02), 2))
        except Exception:
            cohesion = 0.60

        locations = sorted({c["location"] for c in group if c.get("location")})
        departments = sorted({c["department"] for c in group if c.get("department")})
        primary_dept = departments[0] if departments else CLASSIFICATION_RULES.get(cat, {}).get("department", "General")

        if len(group) >= 5:
            evidence_level = "High Evidence"
        elif len(group) >= 3:
            evidence_level = "Moderate Evidence"
        else:
            evidence_level = "Early Signal"

        cat_cfg = CLASSIFICATION_RULES.get(cat, {})
        suspected_cause = cat_cfg.get("suspected_causes", {}).get(
            pat_name,
            f"Suspected recurring operational or maintenance bottleneck related to {pat_name.lower()}."
        )
        recommended_investigation = cat_cfg.get("investigations", {}).get(
            pat_name,
            f"Review recent departmental tickets, maintenance logs, and field inspection records in {', '.join(locations[:3])}."
        )

        # Deterministic ID based on category + pattern
        slug = re.sub(r"[^a-z0-9]+", "-", f"{cat}-{pat_name}".lower()).strip("-")[:40]
        rc_id = f"RC-{slug}"

        reports.append({
            "id": rc_id,
            "pattern_title": pat_name,
            "category": cat,
            "department": primary_dept,
            "related_count": len(group),
            "affected_locations": locations,
            "related_complaint_ids": [c["id"] for c in group],
            "common_keywords": common_kws,
            "suspected_cause": suspected_cause,
            "evidence_level": evidence_level,
            "confidence_score": cohesion,
            "recommended_investigation": recommended_investigation,
            "verification_status": "Suspected Root Cause"
        })

    reports.sort(key=lambda r: (r["related_count"], r["confidence_score"]), reverse=True)
    return reports


def build_recommendations_for_patterns(patterns: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    recs = []
    for p in patterns:
        cat = p["category"]
        pat_name = p["pattern_title"]
        cat_cfg = CLASSIFICATION_RULES.get(cat, {})
        rec_tuple = cat_cfg.get("recommendations", {}).get(pat_name)

        if rec_tuple:
            action_title, action_steps = rec_tuple
        else:
            action_title = f"Preventive Audit for {pat_name}"
            action_steps = [
                f"Inspect recurring complaint locations: {', '.join(p['affected_locations'][:3])}.",
                f"Review maintenance and SLA logs in {p['department']}.",
                "Assign a dedicated field supervisor to verify root cause.",
                "Monitor repeat complaint volume over the next 30 days."
            ]

        slug = re.sub(r"[^a-z0-9]+", "-", f"{cat}-{pat_name}".lower()).strip("-")[:38]
        rec_id = f"REC-{slug}"
        priority = "Critical" if p["related_count"] >= 6 else ("High" if p["related_count"] >= 3 else "Medium")

        recs.append({
            "id": rec_id,
            "root_cause_id": p["id"],
            "category": cat,
            "department": p["department"],
            "problem_summary": f"{p['related_count']} related complaints detected for '{pat_name}' across {', '.join(p['affected_locations'][:3])}.",
            "suspected_cause": p["suspected_cause"],
            "action_title": action_title,
            "action_steps": action_steps,
            "priority": priority
        })
    return recs
