// Clearly-labeled SIMULATED DEMO data.
// Used ONLY when the visitor explicitly chooses "Try Simulated Demo" without an API key.
// Never substituted silently for failed live browser-runtime execution.
// Contains NO fabricated external market citations or statistics.

function getScenario(ideaText) {
  const t = (ideaText || "").toLowerCase();
  if (t.includes("3d") || t.includes("tour") || t.includes("flat") || t.includes("rental") || t.includes("pune")) return "A";
  if (t.includes("internship") || t.includes("student") || t.includes("college") || t.includes("application")) return "B";
  return "C";
}

export function getMockClarify(ideaText) {
  const s = getScenario(ideaText);
  if (s === "A") {
    return {
      socratic_questions: [
        { id: "q1", target_variable: "LANDLORD_ADOPTION", question_text: "What evidence do you have that busy landlords will film their own flats instead of handing the task to a broker?", contextual_rationale: "If landlords refuse self-recording, you need a photographer supply side — changing unit economics completely." },
        { id: "q2", target_variable: "WILLINGNESS_TO_PAY", question_text: "What makes a landlord pay for a 3D tour instead of sending free phone photos or a quick WhatsApp video call?", contextual_rationale: "Free visual workarounds already exist. Your paid advantage needs to be unmistakable." },
        { id: "q3", target_variable: "VISUAL_QUALITY_THRESHOLD", question_text: "How will you prevent dim lighting and shaky amateur clips from reducing tenant trust in the final tour?", contextual_rationale: "Poor 3D reconstruction can hurt conversion compared with crisp still photos." }
      ]
    };
  }
  if (s === "B") {
    return {
      socratic_questions: [
        { id: "q1", target_variable: "PROBLEM_ROOT_CAUSE", question_text: "When students miss internships, is it because they lost track of deadlines, or because their applications weren't competitive enough?", contextual_rationale: "A tracker solves organization, not resume strength or interview conversion." },
        { id: "q2", target_variable: "SWITCHING_COST", question_text: "What exact failure happens inside Google Sheets or Notion that would force a student to adopt a new app?", contextual_rationale: "Free spreadsheets already handle basic tracking adequately." },
        { id: "q3", target_variable: "MONETIZATION_PATHWAY", question_text: "Who is the real economic buyer — students, college placement cells, or recruiters — and what measurable outcome makes them pay?", contextual_rationale: "B2C student pricing and B2B institutional sales require entirely different products." }
      ]
    };
  }
  return {
    socratic_questions: [
      { id: "q1", target_variable: "TARGET_USER_SPECIFICITY", question_text: "Who is the single most specific person experiencing this problem right now — their role, workflow, and last attempt to solve it?", contextual_rationale: "Broad target users produce vague assumptions that cannot be cleanly tested." },
      { id: "q2", target_variable: "EXISTING_WORKAROUND", question_text: "What does that user do today instead — and at what exact moment does the workaround break down?", contextual_rationale: "The breakdown point defines your real wedge." },
      { id: "q3", target_variable: "SUCCESS_DEFINITION", question_text: "What observable outcome happens in 30 days if this works, and how would you measure it without relying on compliments?", contextual_rationale: "Observable behavior separates real demand from polite feedback." }
    ]
  };
}

export function getMockAnalyze(ideaText, qa = []) {
  const s = getScenario(ideaText);
  const userFacts = qa
    .filter((item) => item?.answer && String(item.answer).trim().length > 0)
    .map((item) => `Founder stated (${item.question_text.slice(0, 48)}…): "${String(item.answer).trim().slice(0, 140)}"`);

  if (s === "A") {
    return {
      debate: {
        strategist: {
          verdict: "Remote renters shortlisting flats from another city face real friction deciding which properties are worth visiting in person. A lightweight smartphone workflow could carve out an initial wedge if it saves landlords wasted showings.",
          key_points: [
            "Wedge hypothesis: remote relocators feel stronger trust friction than local renters",
            "Self-serve smartphone capture could dramatically lower cost versus hiring DSLR crews",
            "Supply-led distribution: listings shared in rental groups expose both landlords and tenants"
          ],
          opportunity_score: 68,
          stated_evidence: userFacts.slice(0, 2),
          unverified_guesses: [
            "Remote renters strongly prefer 3D tours over clean photos + live video walkthroughs",
            "Self-serve listings will grow organically through tenant-to-landlord referrals"
          ],
          target_wedge: "Tech-comfortable property owners renting to relocating professionals",
          distribution_hypothesis: "Share sample 3D walkthrough links inside city relocation groups"
        },
        risk_analyst: {
          verdict: "Two load-bearing risks dominate: whether landlords will actually self-record, and whether consumer phone footage yields trustworthy quality in typical indoor lighting. Both remain completely unverified.",
          key_points: [
            "Broker delegation habit may block self-service adoption",
            "Free alternatives (photos + WhatsApp video) already cover the basic preview need",
            "Unproven processing turnaround and lighting reliability on amateur recordings"
          ],
          risk_score: 74,
          stated_evidence: userFacts.slice(0, 1),
          unverified_guesses: [
            "Landlords perceive enough pain with unqualified visits to pay per tour",
            "Smartphone-captured 3D output clears the tenant trust threshold reliably"
          ]
        },
        devils_advocate: {
          verdict: "This assumes tenants want spatial immersion when they may actually want verification that the flat is real, clean, and honestly represented. A shaky 3D tour can trigger more distrust than a quick uncut WhatsApp video.",
          key_points: [
            "Core need may be 'anti-scam trust', not '3D viewing convenience'",
            "A human broker or uncut phone walkthrough costs zero software effort",
            "Listing platforms own discovery; standalone tour tools risk weak repeat usage"
          ],
          challenge_score: 71,
          stated_evidence: [],
          unverified_guesses: [
            "Tenants will trust a generated 3D model more than a live video call",
            "Landlords will pay directly instead of expecting portals to bundle it"
          ],
          alternative_solutions: [
            "Uncut 60-second WhatsApp video walkthrough with timestamp verification",
            "Fixed-fee local photographer shooting wide-angle stills + floor plan sketch",
            "Listing directly on existing portals with verified-owner badges"
          ],
          kill_condition: "Fewer than 2 of 10 interviewed landlords say remote tenant previews waste meaningful time."
        }
      },
      blueprint: {
        sharpened_problem_statement: "Landlords renting to remote tenants need a fast, trustworthy way to pre-qualify serious viewers without hiring expensive crews or handling repeated video calls.",
        conflicting_assumptions: [
          {
            topic: "Self-Service Capture vs. Broker Habits",
            positions: "Strategist assumes smartphone self-capture removes cost friction; Risk Analyst warns landlords delegate filming to brokers.",
            resolution_question: "Ask the last 10 landlords who listed a flat: who actually took the photos and hosted the first preview?"
          },
          {
            topic: "3D Immersion vs. Trust Verification",
            positions: "Strategist assumes 3D tours drive shortlist confidence; Devil's Advocate argues uncut video builds more trust for free.",
            resolution_question: "Show relocating tenants both a 3D splat and a 60-second uncut walkthrough of the same flat and ask which makes them book a visit."
          }
        ],
        evidence_vs_guesses: {
          evidence: userFacts.length ? userFacts : ["Founder supplied the initial idea statement only; no customer interview evidence provided yet."],
          guesses: [
            "Landlords will voluntarily self-record smartphone walkthroughs",
            "Landlords will pay per tour instead of using free WhatsApp video calls",
            "Amateur smartphone captures produce trustworthy 3D tours under indoor lighting"
          ],
          disclaimer: "SIMULATED DEMO — Illustrative structured output only; no live agent calls or market research statistics."
        },
        riskiest_hypothesis: {
          statement: "Landlords will voluntarily film their own flat walkthroughs and pay for a 3D tour rather than using free photos or WhatsApp video.",
          dimension: "DESIRABILITY",
          confidence_score: 34,
          why_riskiest: "If landlords won't adopt self-recording or pay, the technical pipeline solves a non-existent self-serve workflow."
        },
        validation_experiment: {
          title: "Concierge Walkthrough Comparison Test",
          hypothesis_tested: "Remote tenants trust a 3D tour meaningfully more than an uncut video, and landlords ask about pricing after seeing a demo.",
          method: "Manual concierge + side-by-side preference interview (no app built yet)",
          steps: [
            "Record one apartment twice: a 60-second uncut phone walkthrough and a manual 3D tour.",
            "Show both to 5 prospective renters and record which one drives a concrete visit question.",
            "Contact 10 active landlords asking how they handled their last remote inquiry (do not pitch first)."
          ],
          success_threshold: "At least 5/10 landlords report pain with remote pre-qualification AND 4/5 renters prefer the 3D tour over uncut video.",
          kill_signal: "Renters prefer the uncut video or landlords delegate all media capture to brokers.",
          timebox: "72 hours"
        },
        assumptions_matrix: [
          { id: "a1", dimension: "DESIRABILITY", assumption_statement: "Landlords will voluntarily record their own flat walkthroughs using a smartphone.", confidence_assessment: { confidence_score: 34, qualitative_label: "LOW", contributing_factors: ["No interview evidence yet", "Free broker/photo habits exist"] } },
          { id: "a2", dimension: "VIABILITY", assumption_statement: "Landlords will pay per tour rather than relying on free photos or WhatsApp calls.", confidence_assessment: { confidence_score: 39, qualitative_label: "LOW", contributing_factors: ["No pricing conversations completed", "Strong free substitutes exist"] } },
          { id: "a3", dimension: "FEASIBILITY", assumption_statement: "Consumer phone footage under typical indoor lighting produces tenant-ready 3D quality.", confidence_assessment: { confidence_score: 56, qualitative_label: "MODERATE", contributing_factors: ["3D pipelines exist technically", "Lighting & stability variance untested on target flats"] } }
        ],
        prioritized_roadmap: [
          { sequence_number: 1, target_assumptions: ["a1"], mitigation_action: "Interview 10 active landlords about how they handled their last remote tenant inquiry (no pitching).", test_metrics: "5/10 describe concrete friction or wasted visits with remote inquiries." },
          { sequence_number: 2, target_assumptions: ["a2"], mitigation_action: "Offer a one-off manual tour at a concrete price to landlords who reported pain.", test_metrics: "2/5 ask concrete delivery or booking follow-up questions." },
          { sequence_number: 3, target_assumptions: ["a3"], mitigation_action: "Compare a manual 3D capture vs. uncut phone video in front of 5 flat-hunters.", test_metrics: "4/5 say the 3D output is clear enough to shortlist a visit." }
        ],
        immediate_next_step: {
          action_item: "Message 5 active landlords today and ask one question: how did you pre-screen your last remote tenant before they visited?",
          objective: "Replace assumption a1 with real behavioral evidence before writing pipeline code."
        },
        scenarios: {
          optimistic: { probability: 0.2, headline: "Qualitative upside: strong niche among remote-rental landlords", key_conditions: ["Self-serve capture works reliably", "Tenants cite tours as decisive"], impact_score: 8, estimated_timeline: "Qualitative sketch" },
          neutral: { probability: 0.55, headline: "Qualitative base: becomes a service-assisted agency wedge", key_conditions: ["Owners pay only when someone films for them", "Modest repeat usage"], impact_score: 5, estimated_timeline: "Qualitative sketch" },
          pessimistic: { probability: 0.25, headline: "Qualitative pivot: free uncut video wins on trust and effort", key_conditions: ["Landlords decline self-recording", "No willingness to pay above zero"], impact_score: 2, estimated_timeline: "Qualitative sketch" }
        }
      }
    };
  }

  if (s === "B") {
    return {
      debate: {
        strategist: {
          verdict: "Internship discovery and application follow-ups are fragmented across email, sheets, and messaging threads. Peer-to-peer cohort sharing gives a campus product a plausible low-cost distribution wedge.",
          key_points: [
            "Wedge hypothesis: students applying in high volume during peak placement windows",
            "Campus cohorts create natural peer sharing loops if the tool saves real time",
            "Institutional placement cells represent a potential B2B buyer path"
          ],
          opportunity_score: 62,
          stated_evidence: userFacts.slice(0, 2),
          unverified_guesses: [
            "Students actively search for dedicated tracking tools over free spreadsheets",
            "Placement cells would pay for cohort visibility"
          ],
          target_wedge: "Final-year students actively applying to 15+ internships simultaneously",
          distribution_hypothesis: "Seed one reusable template inside a college cohort group"
        },
        risk_analyst: {
          verdict: "Free, flexible substitutes (Notion, Google Sheets, email labels) already solve basic tracking. Building a dedicated app before proving willingness to switch — or identifying who pays — carries high execution risk.",
          key_points: [
            "Direct B2C monetization with students is historically difficult",
            "High churn once a student secures a single internship",
            "Feature creep into reminders/integrations before core demand is proven"
          ],
          risk_score: 72,
          stated_evidence: userFacts.slice(0, 1),
          unverified_guesses: [
            "Missed deadlines are a major cause of lost internships",
            "Students will maintain status updates after week one"
          ]
        },
        devils_advocate: {
          verdict: "Tracking doesn't get anyone hired. Most missed internships trace back to resume fit, referrals, or application timing — not spreadsheet disorganization. Students may abandon the tracker precisely when rejection fatigue peaks.",
          key_points: [
            "Tracking is an administrative wrapper, not the outcome users actually want",
            "Zero switching moat compared with a pre-built Notion or Sheets template",
            "Placement offices may prefer simple spreadsheets they already control"
          ],
          challenge_score: 75,
          stated_evidence: [],
          unverified_guesses: [
            "Better tracking meaningfully improves internship offer rates",
            "Students prefer a standalone app over automated email parsing"
          ],
          alternative_solutions: [
            "Free shared Google Sheet / Notion internship tracker template",
            "Gmail label + calendar reminder workflow",
            "College placement office portal"
          ],
          kill_condition: "Students given a free one-page template stop updating it within 7 days."
        }
      },
      blueprint: {
        sharpened_problem_statement: "Active student applicants juggling many roles across portals and emails want fewer missed deadlines without manual spreadsheet upkeep.",
        conflicting_assumptions: [
          {
            topic: "Operational Friction vs. Hiring Outcomes",
            positions: "Strategist frames missed follow-ups as a painful workflow gap; Devil's Advocate argues resume/referral quality drives outcomes, not tracking.",
            resolution_question: "Interview 8 applicants and count how many actually lost an interview due to a missed email vs. no callback."
          },
          {
            topic: "B2C Viral Loop vs. B2B Buyer Reality",
            positions: "Strategist highlights campus sharing; Risk Analyst flags weak student willingness to pay and episodic churn.",
            resolution_question: "Test whether placement officers or students express concrete budget ownership."
          }
        ],
        evidence_vs_guesses: {
          evidence: userFacts.length ? userFacts : ["Founder supplied the initial idea statement only; no student interviews provided yet."],
          guesses: [
            "Students miss opportunities primarily from poor tracking",
            "A standalone app outperforms free Notion/Sheets templates",
            "Either students or colleges will pay for tracking software"
          ],
          disclaimer: "SIMULATED DEMO — Illustrative structured output only; no live agent calls or market research statistics."
        },
        riskiest_hypothesis: {
          statement: "An identifiable buyer (students or placement cells) values solved tracking friction enough to switch from free spreadsheets and pay.",
          dimension: "VIABILITY",
          confidence_score: 29,
          why_riskiest: "Without a clear paying buyer and switching trigger, even great engagement won't sustain the product."
        },
        validation_experiment: {
          title: "No-Code Template Retention Test",
          hypothesis_tested: "Students applying right now will consistently track applications for 7 days and ask for automated follow-ups.",
          method: "Shared Google Sheet/Notion template + 7-day behavioral check",
          steps: [
            "Ask 10 active applicants how they tracked their last 5 applications.",
            "Share a clean free tracker template with no login friction.",
            "Check actual unprompted updates on Day 3 and Day 7."
          ],
          success_threshold: "At least 6/10 log 3+ applications unprompted and 4/10 keep updating on Day 7.",
          kill_signal: "Fewer than 2/10 touch the template after Day 2.",
          timebox: "7 days"
        },
        assumptions_matrix: [
          { id: "a1", dimension: "DESIRABILITY", assumption_statement: "Students lose real opportunities due to scattered tracking rather than response rates.", confidence_assessment: { confidence_score: 46, qualitative_label: "LOW", contributing_factors: ["Root cause unverified", "Existing workarounds may suffice"] } },
          { id: "a2", dimension: "VIABILITY", assumption_statement: "Students or placement cells will pay rather than staying on free tools.", confidence_assessment: { confidence_score: 29, qualitative_label: "LOW", contributing_factors: ["No budget conversations yet", "Strong free substitutes"] } },
          { id: "a3", dimension: "FEASIBILITY", assumption_statement: "A lean team can ship core tracking and reminders rapidly.", confidence_assessment: { confidence_score: 72, qualitative_label: "MODERATE", contributing_factors: ["Standard web stack fits well", "Email auto-sync adds complexity"] } }
        ],
        prioritized_roadmap: [
          { sequence_number: 1, target_assumptions: ["a2"], mitigation_action: "Run 5 brief conversations with placement coordinators and active applicants about paid tools they already buy.", test_metrics: "At least 2 identify a concrete budget line or price point." },
          { sequence_number: 2, target_assumptions: ["a1"], mitigation_action: "Audit 8 recent internship searches for actual missed-deadline incidents.", test_metrics: "5/8 recount a specific missed opportunity from disorganization." },
          { sequence_number: 3, target_assumptions: ["a3"], mitigation_action: "Deliver a single-screen tracker or template and measure 7-day unprompted retention.", test_metrics: "4/10 keep updating on Day 7 without nudges." }
        ],
        immediate_next_step: {
          action_item: "Ask 5 students currently applying to internships: walk me through the last deadline you almost missed and how you tracked it.",
          objective: "Verify root-cause pain before writing application code."
        },
        scenarios: {
          optimistic: { probability: 0.15, headline: "Qualitative upside: placement-cell B2B workflow adoption", key_conditions: ["Colleges value cohort tracking", "Automated email ingestion removes upkeep"], impact_score: 8, estimated_timeline: "Qualitative sketch" },
          neutral: { probability: 0.55, headline: "Qualitative base: popular free student utility, hard to monetize", key_conditions: ["Steady seasonal usage", "Low conversion to paid"], impact_score: 4, estimated_timeline: "Qualitative sketch" },
          pessimistic: { probability: 0.3, headline: "Qualitative pivot: users stick with Sheets/WhatsApp", key_conditions: ["No sharp pain beyond spreadsheets", "Weak day-7 retention"], impact_score: 2, estimated_timeline: "Qualitative sketch" }
        }
      }
    };
  }

  return {
    debate: {
      strategist: {
        verdict: "The core opportunity depends on isolating one narrow user persona with an urgent, repeated workaround breakdown. Cheap early conversations can sharply narrow the scope before building.",
        key_points: [
          "Focus on a single painful trigger moment rather than a broad category",
          "Validate willingness to change behavior before investing in polish",
          "Keep the first testable offer manual and fast to iterate"
        ],
        opportunity_score: 57,
        stated_evidence: userFacts.slice(0, 2),
        unverified_guesses: [
          "The target user prioritizes this pain over competing weekly tasks",
          "An early wedge can grow into a repeatable acquisition channel"
        ],
        target_wedge: "Narrowest segment already spending time or money on workarounds",
        distribution_hypothesis: "Direct outreach to 10 people actively displaying the workaround"
      },
      risk_analyst: {
        verdict: "Without behavioral evidence from real users, desirability and viability remain speculative. Committing engineering effort now risks optimizing an unvalidated assumption.",
        key_points: [
          "No confirmed past-behavior proof attached to the problem claim",
          "Unclear economic buyer or concrete payment trigger",
          "Existing manual habits carry zero switching cost"
        ],
        risk_score: 76,
        stated_evidence: userFacts.slice(0, 1),
        unverified_guesses: [
          "Problem frequency justifies a dedicated product",
          "Users will pay rather than tolerating existing hacks"
        ]
      },
      devils_advocate: {
        verdict: "If this pain is urgent, ask why users haven't already cobbled together a crude fix — or why past attempts stalled. Distinguish between a mild founder annoyance and a must-solve problem.",
        key_points: [
          "Compliments from friends do not validate real demand",
          "Simpler manual or spreadsheet substitutes often beat early apps",
          "Distribution can be harder to crack than building the MVP"
        ],
        challenge_score: 79,
        stated_evidence: [],
        unverified_guesses: [
          "Target users feel this urgency outside the founder's immediate circle",
          "Switching effort is lower than the perceived gain"
        ],
        alternative_solutions: [
          "Existing spreadsheets, docs, or messaging-based workflows",
          "Manual human service / concierge substitute",
          "Doing nothing and absorbing the occasional friction"
        ],
        kill_condition: "10 target users cannot recall a recent costly failure caused by this problem."
      }
    },
    blueprint: {
      sharpened_problem_statement: "Early-stage founders need a fast way to expose their riskiest unverified assumption and test it with real behavioral evidence before committing build time.",
      conflicting_assumptions: [
        {
          topic: "Urgent Pain vs. Mild Inconvenience",
          positions: "Strategist assumes a narrow wedge exists; Devil's Advocate warns users may prefer doing nothing or using crude hacks.",
          resolution_question: "Ask target users about the last time the problem cost them real time or money."
        }
      ],
      evidence_vs_guesses: {
        evidence: userFacts.length ? userFacts : ["Founder supplied the initial idea text only; no external behavioral evidence yet."],
        guesses: [
          "Target users experience this problem urgently and repeatedly",
          "Users will pay instead of relying on free/manual alternatives",
          "The proposed workflow lowers friction enough to justify switching"
        ],
        disclaimer: "SIMULATED DEMO — Illustrative structured output only; no live agent calls or market research statistics."
      },
      riskiest_hypothesis: {
        statement: "Target users will actively switch from their current workaround and pay or commit resources for a better outcome.",
        dimension: "VIABILITY",
        confidence_score: 32,
        why_riskiest: "No past-spend or switching evidence exists yet; viability collapses if current hacks feel good enough."
      },
      validation_experiment: {
        title: "Mom Test Problem & Workaround Sprint",
        hypothesis_tested: "Target users experienced a concrete, costly failure of their current workaround in the past 30 days.",
        method: "Structured problem interviews (zero pitching)",
        steps: [
          "List 10 specific people matching your narrowest target segment.",
          "Ask each to walk through the last time they faced this problem and what it cost.",
          "Track unprompted frustration and active paid/time-heavy workarounds."
        ],
        success_threshold: "At least 6/10 cite a concrete recent incident and 3/10 actively pay or spend substantial time working around it.",
        kill_signal: "Fewer than 2/10 describe a recent failure worth fixing.",
        timebox: "48 hours"
      },
      assumptions_matrix: [
        { id: "a1", dimension: "DESIRABILITY", assumption_statement: "Target users feel this pain urgently enough to prioritize fixing it.", confidence_assessment: { confidence_score: 40, qualitative_label: "LOW", contributing_factors: ["No user interviews yet", "Frequency unverified"] } },
        { id: "a2", dimension: "VIABILITY", assumption_statement: "Users will pay rather than staying on free/manual workarounds.", confidence_assessment: { confidence_score: 32, qualitative_label: "LOW", contributing_factors: ["No pricing tests yet", "Free alternatives unmapped"] } },
        { id: "a3", dimension: "FEASIBILITY", assumption_statement: "The minimum useful outcome can be delivered reliably with current resources.", confidence_assessment: { confidence_score: 62, qualitative_label: "MODERATE", contributing_factors: ["Scope not yet fixed", "Needs a manual prototype spike"] } }
      ],
      prioritized_roadmap: [
        { sequence_number: 1, target_assumptions: ["a2"], mitigation_action: "Ask 5 target users what they currently spend (time or money) handling this problem.", test_metrics: "3/5 cite real current spend or measurable time loss." },
        { sequence_number: 2, target_assumptions: ["a1"], mitigation_action: "Run 10 Mom Test interviews focused strictly on past incidents.", test_metrics: "6/10 share a recent unprompted breakdown story." },
        { sequence_number: 3, target_assumptions: ["a3"], mitigation_action: "Deliver the outcome manually once for a real user before automating.", test_metrics: "User confirms the output solved their problem without coaching." }
      ],
      immediate_next_step: {
        action_item: "Message 1 real person in your target segment today and ask for 5 minutes about how they handled this problem last time — without pitching your idea.",
        objective: "Replace assumption a1 with firsthand behavioral evidence."
      },
      scenarios: {
        optimistic: { probability: 0.2, headline: "Qualitative upside: sharp validated wedge ready for lean MVP", key_conditions: ["Clear recent breakdown stories", "Confirmed spend on alternatives"], impact_score: 8, estimated_timeline: "Qualitative sketch" },
        neutral: { probability: 0.55, headline: "Qualitative base: real pain requiring monetization iteration", key_conditions: ["Users engage but resist pricing"], impact_score: 4, estimated_timeline: "Qualitative sketch" },
        pessimistic: { probability: 0.25, headline: "Qualitative pivot: founder problem, weak external urgency", key_conditions: ["Current workarounds feel good enough"], impact_score: 2, estimated_timeline: "Qualitative sketch" }
      }
    }
  };
}
