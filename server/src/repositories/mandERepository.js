import { query } from "../config/db.js";
import { toApi, toApiList, Where, likePattern, camelToSnake } from "../db/sql.js";

// Form fields a public submitter may set, by type. Admin-only columns
// (status, reviewedBy, adminNotes, pdfUrl …) are deliberately absent.
const INT = ["yearEstablished", "attendanceTeaching", "attendanceNonTeaching", "teachingStaffMale",
  "teachingStaffFemale", "nonTeachingStaffMale", "nonTeachingStaffFemale", "permanentStaff", "temporaryStaff",
  "totalBoys", "totalGirls", "learnersWithSpecialNeeds", "dropoutCount", "classroomsRating"];
const ARRAY = ["dropoutReasons", "typesOfIndiscipline", "examinationSyllabus", "recentMonitoringAgency",
  "schoolDoesWell", "areasForImprovement", "recommendations"];
const DATE = ["visitDate"];
const TEXT = ["schoolName", "schoolEmail", "state", "lga", "gps", "schoolAddress", "location", "session",
  "schoolTelephone", "schoolType", "categoryOfSchool", "schoolClass",
  "internalExamResults", "waecResults", "necoResults", "nbaisResults", "nabtebResults", "waecPerformance",
  "necoPerformance", "nbaisPerformance", "nabtebPerformance", "schoolPrefects", "learnersRepCouncil",
  "communityContribution", "coCurricularActivities", "breaktime", "orderlyMovement", "selfEsteemDisplay",
  "genderEquality", "classroomFurniture", "adminBlock", "staffOffices", "laboratories", "sportingFacilities",
  "clinic", "hostels", "diningHall", "guidanceCounsellingUnit", "guidanceCounsellingPersonnel", "library", "ict",
  "waterFacility", "electricitySupply", "alternativePower", "incinerator", "schoolFarm", "otherRevenue",
  "casesOfIndiscipline", "openDays", "extraSupport", "specialNeedsProvision", "documentedSchoolRules",
  "learnersSafeToReport", "genderIncentives", "mentorPatron", "mentoringByTeachers", "securityFenced",
  "fireExtinguishers", "securityEmergencyNumber", "safeSchoolsInitiative", "othersQualityCare",
  "schoolEnvironment", "lessonPlan", "learningObjectivesPlan", "learningObjectivesBoard", "knowledgeOfTopic",
  "classroomManagement", "learningResource", "teachingMethodology", "learnersParticipation", "lessonEvaluation",
  "nationalCurriculum", "internalExamResultsCurriculum", "externalExamResults", "externalExamPerformance",
  "clubsAndSocieties", "schemeOfWork", "continuousAssessmentRecords", "visionMissionStatement",
  "attendanceRegister", "logbook", "rewardBook", "punishmentBook", "visitorsBook", "schoolSelfEvaluation",
  "laurelsWon", "recentMonitoring", "recentMonitoringYear", "recordKeeping", "committeeSystem",
  "monitoringSupervision", "empoweringVP", "teachersMotivation", "principalName", "principalPhone",
  "evaluatorName", "leadEvaluatorName"];
const TRIMMED = new Set(["schoolName", "schoolEmail", "state", "lga"]);

// "empoweringVP" → empowering_v_p by the generic rule; map the column explicitly.
const COLUMN_OVERRIDES = { empoweringVP: "empowering_vp" };
const columnFor = (key) => COLUMN_OVERRIDES[key] || camelToSnake(key);

const toInt = (v) => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
};
const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const toArray = (v) => (v === undefined || v === null || v === "" ? [] : (Array.isArray(v) ? v : [v]).map(String));

/** Coerce a raw request body into column values (unknown keys dropped). */
function formValues(body) {
  const values = {};
  for (const k of TEXT) {
    if (body[k] === undefined || body[k] === null) continue;
    let v = String(body[k]);
    if (TRIMMED.has(k)) v = v.trim();
    if (k === "schoolEmail") v = v.toLowerCase();
    values[k] = v;
  }
  for (const k of INT) if (body[k] !== undefined) values[k] = toInt(body[k]);
  for (const k of DATE) if (body[k] !== undefined) values[k] = toDate(body[k]);
  for (const k of ARRAY) values[k] = toArray(body[k]);
  return values;
}

/** Map API (camelCase) back from DB row, fixing the one irregular column name. */
function shape(row) {
  if (!row) return null;
  const out = toApi(row);
  if ("empoweringVp" in out) {
    out.empoweringVP = out.empoweringVp;
    delete out.empoweringVp;
  }
  return out;
}

async function insert(values) {
  const entries = Object.entries(values).filter(([, v]) => v !== undefined);
  const cols = entries.map(([k]) => columnFor(k));
  const params = entries.map(([, v]) => v);
  const placeholders = params.map((_, i) => `$${i + 1}`);
  const { rows } = await query(
    `insert into mande_submissions (${cols.join(", ")}) values (${placeholders.join(", ")}) returning *`,
    params
  );
  return shape(rows[0]);
}

export const createWeb = (body) => insert({ ...formValues(body), submissionType: "web" });

export const createPdf = ({ schoolName, schoolEmail, state, evaluatorName, pdfUrl, pdfCloudinaryId }) =>
  insert({ submissionType: "pdf", schoolName, schoolEmail, state, evaluatorName, pdfUrl, pdfCloudinaryId });

const LIST_COLUMNS = `id, school_name, school_email, state, submission_type, status, created_at, pdf_url,
  evaluator_name, principal_name`;

export async function list({ status, state, type, search } = {}, { limit, skip }) {
  const w = new Where();
  w.addIf(status, "status = ?");
  if (state) w.add("state ilike ?", likePattern(state));
  w.addIf(type, "submission_type = ?");
  if (search) w.add("search @@ websearch_to_tsquery('simple', ?)", search);
  const countParams = [...w.params];
  const { rows } = await query(
    `select ${LIST_COLUMNS} from mande_submissions ${w.sql} order by created_at desc
     limit ${w.next(limit)} offset ${w.next(skip)}`,
    w.params
  );
  const { rows: c } = await query(`select count(*)::int as n from mande_submissions ${w.sql}`, countParams);
  return { data: toApiList(rows), total: c[0].n };
}

export async function getById(id) {
  const { rows } = await query("select * from mande_submissions where id = $1", [id]);
  return shape(rows[0]);
}

export async function updateStatus(id, { status, adminNotes, reviewedBy }) {
  const reviewed = status === "reviewed";
  const { rows } = await query(
    `update mande_submissions set
       status = $2,
       admin_notes = case when $3::boolean then $4 else admin_notes end,
       reviewed_by = case when $5::boolean then $6 else reviewed_by end,
       reviewed_at = case when $5::boolean then now() else reviewed_at end
     where id = $1 returning *`,
    [id, status, adminNotes !== undefined, adminNotes ?? null, reviewed, reviewedBy || null]
  );
  return shape(rows[0]);
}
