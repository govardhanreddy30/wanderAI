import json
import os
import sys
from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

OUT_DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("Vulnerability Test Results")
OUT_DIR.mkdir(parents=True, exist_ok=True)

FINDINGS = [
    ["SEC-001", "Critical", "Broken Authentication & Client-Side Price Manipulation", "gemini-smart-trip-planner (2)/server.ts", "POST /api/tickets/book", "Endpoint lacks authentication and passes client-supplied ticketOffer.priceInr directly to PaymentProvider.createPaymentOrder.", "An unauthenticated caller submits a forged ticketOffer with a minimal priceInr to initiate a booking for an arbitrary amount.", "Financial loss, unauthorized flight booking, Stripe order abuse.", "Verify Firebase ID token via firebase-admin, compute pricing server-side, and confirm Stripe payment via webhook."],
    ["SEC-002", "Critical", "Missing Authentication Middleware on Backend API", "gemini-smart-trip-planner (2)/server.ts; backend/routes/aiRoutes.ts", "/api/ai/*, /api/itinerary/generate, /api/chat/message, /api/tickets/book", "No Express authentication middleware verifies Firebase ID tokens or JWTs on protected backend endpoints.", "Direct HTTP requests to /api/* bypass the frontend login screen completely.", "Unauthorized access to paid AI/travel APIs and compute exhaustion.", "Add Express auth middleware validating Firebase ID tokens on all non-public routes."],
    ["SEC-003", "Critical", "Critical & High Dependency Vulnerabilities", "gemini-smart-trip-planner (2)/package.json", "Application-wide", "npm audit --omit=dev reports 18 vulnerabilities (3 Critical, 10 High, 5 Moderate), including maplibre-gl XSS sanitizer bypass (GHSA-jrc7-96c5-q579).", "Crafted map metadata or compressed HTTP bodies trigger client-side XSS or body-parser DoS.", "Client-side XSS, credential leak on redirects, and server DoS.", "Run npm audit fix and upgrade maplibre-gl (>=5.24.1) and firebase (>=13.5.1)."],
    ["SEC-004", "High", "Permissive Wildcard CORS & Weak CSP", "gemini-smart-trip-planner (2)/server.ts", "/* (All routes)", "Access-Control-Allow-Origin is set to * and CSP permits unsafe-inline, unsafe-eval, and broad http:/https: sources; standard security headers missing.", "Any third-party origin can make cross-origin API calls from a user's browser; weak CSP reduces XSS defense.", "Cross-origin data exposure and weakened XSS mitigation.", "Restrict CORS to an explicit origin allowlist, adopt helmet, and tighten CSP directives."],
    ["SEC-005", "High", "Missing Rate Limiting on AI & Travel Endpoints", "gemini-smart-trip-planner (2)/server.ts; backend/routes/aiRoutes.ts", "/api/itinerary/generate, /api/ai/generate, /api/chat/message", "No rate-limiting middleware protects LLM inference or external travel/payment APIs.", "Automated request floods saturate Ollama or exhaust OpenAI/Amadeus/Stripe quotas.", "Denial of Service and unexpected third-party billing.", "Apply express-rate-limit with strict per-IP and per-user thresholds."],
    ["SEC-006", "High", "Missing Input Validation & Prompt Injection Risk", "gemini-smart-trip-planner (2)/server.ts; aiController.ts; ollamaService.ts", "/api/itinerary/generate, /api/chat/message, /api/hotels/search, /api/tickets/search", "Inputs are destructured without Zod/Joi schema validation, express.json allows 15mb payloads, and user strings are interpolated into LLM prompts.", "Oversized payloads or prompt-override strings in destination/message manipulate LLM JSON output.", "Memory pressure, malformed responses, and LLM prompt injection.", "Reduce JSON body limit to 1mb, validate all inputs with Zod, and isolate user input from system prompts."],
    ["SEC-007", "Medium", "Internal Error Message Leakage", "gemini-smart-trip-planner (2)/backend/controllers/aiController.ts; PaymentProvider.ts", "/api/ai/*, /api/tickets/book", "Raw error.message and SDK error details are returned directly in JSON error responses.", "Malformed requests expose internal provider/SDK error text to callers.", "Information disclosure aiding reconnaissance.", "Log full errors server-side and return generic error messages with correlation IDs."],
    ["SEC-008", "Medium", "Tracked .env & Public Firestore Test Rule", "gemini-smart-trip-planner (2)/.env; firestore.rules", "Firestore /test/connection", ".env exists in the repository directory and firestore.rules permits unauthenticated read on /test/connection.", "Unauthenticated clients can read /test/connection; committed .env risks secret exposure.", "Public Firestore read surface and potential secret leakage.", "Remove .env from version control, rotate any exposed keys, and remove/restrict /test/connection in firestore.rules."],
]

ENDPOINTS = [
    ["/api/health", "GET", "No", "Public", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/ollama/status", "GET", "No", "Public", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/ai/status", "GET", "No (Should require auth)", "Authenticated User", "gemini-smart-trip-planner (2)/backend/routes/aiRoutes.ts"],
    ["/api/ai/generate", "POST", "No (Missing!)", "Authenticated User", "gemini-smart-trip-planner (2)/backend/routes/aiRoutes.ts"],
    ["/api/ai/chat", "POST", "No (Missing!)", "Authenticated User", "gemini-smart-trip-planner (2)/backend/routes/aiRoutes.ts"],
    ["/api/ai/change", "POST", "No (Missing!)", "Authenticated User", "gemini-smart-trip-planner (2)/backend/routes/aiRoutes.ts"],
    ["/api/realtime/weather", "POST", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/grounding/maps", "POST", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/places/details", "GET", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/routing/calculate", "POST", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/chat/message", "POST", "No (Missing!)", "Authenticated User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/itinerary/generate", "POST", "No (Missing!)", "Authenticated User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/tickets/search", "GET", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/tickets/book", "POST", "No (Missing!)", "Authenticated User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/hotels/search", "GET", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
    ["/api/flights/status", "GET", "No", "Public / User", "gemini-smart-trip-planner (2)/server.ts"],
]

DEPENDENCIES = [
    ["maplibre-gl", "<5.24.1", "Critical", "GHSA-jrc7-96c5-q579", "XSS Sanitizer Bypass in DOM.sanitize() via Live NamedNodeMap Removal Skip", "Upgrade to >=6.23.1 (npm audit fix --force)"],
    ["@grpc/grpc-js (via firebase)", "<=1.13.5", "High", "GHSA-m9gg-hp2v-232j / GHSA-f596-whhp-79r4", "Unauthorized certificate auth context & error message disclosure", "Upgrade firebase to >=13.5.1"],
    ["axios", "1.0.0 - 1.21.1", "High", "GHSA-6746-99mh-37fc / GHSA-26pv-57r2-4g6r", "Prototype-polluted unsubscribe crash & allowAbsoluteUrls bypass", "Run npm audit fix"],
    ["body-parser", "<1.20.9", "High", "GHSA-27r3-jxmh-p828", "Denial of Service via trailing bytes after compressed request body", "Run npm audit fix"],
    ["es-toolkit", ">=1.26.0 <1.53.1", "High", "GHSA-mc5p-3gj7-h877", "compat template compiles attacker-controlled options into executable source", "Run npm audit fix"],
    ["follow-redirects", "1.16.0 - 1.16.1", "High", "GHSA-q3jh-wrc6-jgq8 / GHSA-8r9p-f939-6h3c", "Cross-origin credential stripping bypasses on redirects", "Run npm audit fix"],
    ["re2js", "2.2.0 - 2.8.6", "High", "npm audit advisory", "High-severity advisory in re2js", "Run npm audit fix"],
    ["glob", "9.0.0 - 14.0.5", "Moderate", "GHSA-qxr8-q827-836c", "ignore patterns lack braceExpandMax limit", "Run npm audit fix"],
    ["minimatch", "7.0.0 - 11.0.7", "Moderate", "GHSA-g3hv-75wg-m249 / GHSA-c859-jr93-m5j4", "ReDoS via globparts amplification & escape mismatch", "Run npm audit fix --force"],
    ["qs", "6.7.0 - 6.16.0", "Moderate", "GHSA-6pq8-jhm2-2vcw", "Uncaught TypeError DoS in qs.stringify with arrayFormat comma", "Run npm audit fix"],
]


def build_workbook(out_file: Path):
    wb = openpyxl.Workbook()
    header_fill = PatternFill("solid", fgColor="1E293B")
    sub_fill = PatternFill("solid", fgColor="334155")
    zebra_fill = PatternFill("solid", fgColor="F8FAFC")
    crit_fill = PatternFill("solid", fgColor="FEE2E2")
    high_fill = PatternFill("solid", fgColor="FFEDD5")
    med_fill = PatternFill("solid", fgColor="FEF3C7")

    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    title_font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    bold_font = Font(name="Calibri", size=10, bold=True, color="0F172A")
    body_font = Font(name="Calibri", size=10, color="1E293B")
    thin = Side(style="thin", color="CBD5E1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    # Sheet 1: Security Findings
    ws1 = wb.active
    ws1.title = "Security Findings"
    ws1.freeze_panes = "A2"
    f_headers = ["Finding ID", "Severity", "Vulnerability Type", "File Path", "Endpoint", "Description", "Exploitation Scenario", "Impact", "Recommended Fix"]
    for c, h in enumerate(f_headers, 1):
        cell = ws1.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border
    for r_idx, row in enumerate(FINDINGS, 2):
        for c_idx, val in enumerate(row, 1):
            cell = ws1.cell(r_idx, c_idx, val)
            cell.font = bold_font if c_idx in (1, 2) else body_font
            cell.border = border
            cell.alignment = Alignment(horizontal="center" if c_idx in (1, 2) else "left", vertical="top", wrap_text=True)
            if r_idx % 2 == 0:
                cell.fill = zebra_fill
            if c_idx == 2:
                if val == "Critical":
                    cell.fill = crit_fill
                elif val == "High":
                    cell.fill = high_fill
                elif val == "Medium":
                    cell.fill = med_fill
    ws1.auto_filter.ref = f"A1:I{len(FINDINGS)+1}"
    for c, w in enumerate([12, 12, 30, 34, 28, 42, 38, 32, 42], 1):
        ws1.column_dimensions[get_column_letter(c)].width = w

    # Sheet 2: Endpoint Inventory
    ws2 = wb.create_sheet("Endpoint Inventory")
    ws2.freeze_panes = "A2"
    e_headers = ["Endpoint", "HTTP Method", "Authentication Required", "Expected Roles", "Controller / File Path"]
    for c, h in enumerate(e_headers, 1):
        cell = ws2.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border
    for r_idx, row in enumerate(ENDPOINTS, 2):
        for c_idx, val in enumerate(row, 1):
            cell = ws2.cell(r_idx, c_idx, val)
            cell.font = body_font
            cell.border = border
            cell.alignment = Alignment(horizontal="center" if c_idx == 2 else "left", vertical="top")
            if r_idx % 2 == 0:
                cell.fill = zebra_fill
    ws2.auto_filter.ref = f"A1:E{len(ENDPOINTS)+1}"
    for c, w in enumerate([28, 14, 24, 22, 48], 1):
        ws2.column_dimensions[get_column_letter(c)].width = w

    # Sheet 3: Dependency Vulnerabilities
    ws3 = wb.create_sheet("Dependency Vulnerabilities")
    ws3.freeze_panes = "A2"
    d_headers = ["Package", "Vulnerable Range", "Severity", "Advisory", "Summary", "Remediation"]
    for c, h in enumerate(d_headers, 1):
        cell = ws3.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = border
    for r_idx, row in enumerate(DEPENDENCIES, 2):
        for c_idx, val in enumerate(row, 1):
            cell = ws3.cell(r_idx, c_idx, val)
            cell.font = bold_font if c_idx == 3 else body_font
            cell.border = border
            cell.alignment = Alignment(horizontal="center" if c_idx == 3 else "left", vertical="top", wrap_text=True)
            if c_idx == 3:
                if val == "Critical":
                    cell.fill = crit_fill
                elif val == "High":
                    cell.fill = high_fill
                elif val == "Moderate":
                    cell.fill = med_fill
    ws3.auto_filter.ref = f"A1:F{len(DEPENDENCIES)+1}"
    for c, w in enumerate([26, 20, 12, 32, 44, 34], 1):
        ws3.column_dimensions[get_column_letter(c)].width = w

    # Sheet 4: Risk Summary
    ws4 = wb.create_sheet("Risk Summary")
    ws4.merge_cells("A1:D1")
    ws4["A1"] = "WanderAI Backend Security Assessment - Risk Summary"
    ws4["A1"].font = title_font
    ws4["A1"].fill = header_fill
    ws4["A1"].alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws4.row_dimensions[1].height = 28

    sum_headers = ["Severity / Category", "Count", "Source Sheet", "Notes"]
    for c, h in enumerate(sum_headers, 1):
        cell = ws4.cell(3, c, h)
        cell.font = header_font
        cell.fill = sub_fill
        cell.border = border
        cell.alignment = Alignment(horizontal="center" if c == 2 else "left")

    last_f = len(FINDINGS) + 1
    last_e = len(ENDPOINTS) + 1
    last_d = len(DEPENDENCIES) + 1
    rows_sum = [
        ("Critical Findings", f'=COUNTIF(\'Security Findings\'!B2:B{last_f}, "Critical")', "Security Findings", "Immediate remediation required"),
        ("High Findings", f'=COUNTIF(\'Security Findings\'!B2:B{last_f}, "High")', "Security Findings", "Remediate prior to production"),
        ("Medium Findings", f'=COUNTIF(\'Security Findings\'!B2:B{last_f}, "Medium")', "Security Findings", "Harden configuration & error handling"),
        ("Low Findings", f'=COUNTIF(\'Security Findings\'!B2:B{last_f}, "Low")', "Security Findings", "Informational / minor"),
        ("Total Security Findings", f"=COUNTA('Security Findings'!A2:A{last_f})", "Security Findings", "All SAST & config findings"),
        ("Total API Endpoints", f"=COUNTA('Endpoint Inventory'!A2:A{last_e})", "Endpoint Inventory", "All Express API routes"),
        ("Key Dependency Advisories", f"=COUNTA('Dependency Vulnerabilities'!A2:A{last_d})", "Dependency Vulnerabilities", "From npm audit --omit=dev (18 total advisories)"),
        ("Overall Security Score (/100)", 38, "Assessment", "Baseline score before remediation"),
    ]
    for idx, (k, f_val, src, note) in enumerate(rows_sum, 4):
        ws4.cell(idx, 1, k).font = bold_font
        c2 = ws4.cell(idx, 2, f_val)
        c2.font = bold_font
        c2.alignment = Alignment(horizontal="center")
        ws4.cell(idx, 3, src).font = body_font
        ws4.cell(idx, 4, note).font = body_font
        for c in range(1, 5):
            ws4.cell(idx, c).border = border
            if idx % 2 == 0:
                ws4.cell(idx, c).fill = zebra_fill
    for c, w in enumerate([30, 14, 26, 44], 1):
        ws4.column_dimensions[get_column_letter(c)].width = w

    wb.save(out_file)
    print(f"Saved {out_file}")


if __name__ == "__main__":
    build_workbook(OUT_DIR / "findings.xlsx")
    build_workbook(OUT_DIR / "endpoint-inventory.xlsx")
