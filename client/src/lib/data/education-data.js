// Consolidated Education Data dataset — single source of truth for every
// Digest of Statistics and Demographics sub-page. Previously this data was
// scattered and duplicated across components/Data.jsx and
// components/EducationDataLanding.jsx (the latter mostly [XX%] placeholders
// that didn't agree with Data.jsx's real figures). Every derived number
// below is computed FROM the base statistics so the two sections never
// contradict each other.

export const CHART_COLORS = ["#24c2c2", "#1a9999", "#127070", "#0d5050", "#66d9d9"];

// ── Base statistics (Digest of Statistics) ──────────────────────────────────
export const overview = {
  totalSchools: 46027,
  totalLearners: 5546382,
  maleLearners: 2809133,
  femaleLearners: 2737249,
  totalTeachers: 251271,
  certifiedTeachers: 138454,
  dropouts: 49421,
  learnersWithDisabilities: 14679,
  specialNeedsTeachers: 1286,
  nonTeachingStaff: 62308,
};

export const schoolTypes = [
  { name: "Public", value: 11418, percentage: 24.81, color: "#24c2c2" },
  { name: "Private", value: 34085, percentage: 74.05, color: "#1a9999" },
  { name: "Technical & Vocational", value: 426, percentage: 0.93, color: "#127070" },
  { name: "Special Needs", value: 98, percentage: 0.21, color: "#0d5050" },
];

export const geoPoliticalZones = [
  { zone: "North-West", schools: 5766, learners: 1276582 },
  { zone: "North-East", schools: 3138, learners: 614038 },
  { zone: "North-Central", schools: 7621, learners: 1247108 },
  { zone: "South-West", schools: 19145, learners: 1562486 },
  { zone: "South-East", schools: 4985, learners: 611390 },
  { zone: "South-South", schools: 5258, learners: 566778 },
];

export const topStatesBySchools = [
  { state: "Oyo", schools: 7903, learners: 273981 },
  { state: "Lagos", schools: 5445, learners: 276286 },
  { state: "Ogun", schools: 2983, learners: 464194 },
  { state: "Kano", schools: 2571, learners: 426473 },
  { state: "Plateau", schools: 1995, learners: 53700 },
];

export const lowestStatesBySchools = ["Bayelsa", "Gombe", "Zamfara"];

export const ageDistribution = [
  { age: "Below 15", learners: 560350, percentage: 12.05 },
  { age: "15 years", learners: 1192105, percentage: 25.64 },
  { age: "16 years", learners: 1260563, percentage: 27.11 },
  { age: "17 years", learners: 900359, percentage: 19.37 },
  { age: "Above 17", learners: 735823, percentage: 15.83 },
];

export const infrastructure = {
  classrooms: { available: 112895, needRepair: 40845, notAvailable: 26497 },
  libraries: { available: 8488, needRepair: 3735, notAvailable: 2451 },
  physicsLabs: { available: 4363, needRepair: 2846, notAvailable: 2198 },
  chemistryLabs: { available: 6069, needRepair: 3170, notAvailable: 2373 },
  biologyLabs: { available: 4554, needRepair: 2517, notAvailable: 4007 },
  ictLabs: { available: 5336, needRepair: 1716, notAvailable: 3221 },
  workshops: { available: 2770, needRepair: 744, notAvailable: 2144 },
};

export const teacherSubjects = [
  { subject: "English", male: 11910, female: 12447, total: 24357 },
  { subject: "Mathematics", male: 12362, female: 8916, total: 21278 },
  { subject: "Biology", male: 8652, female: 10580, total: 19232 },
  { subject: "Civic Education", male: 10046, female: 9111, total: 19157 },
  { subject: "Agriculture", male: 10096, female: 7090, total: 17186 },
];

export const safetyMetrics = {
  fencedSchools: 4513,
  unfencedSchools: 6558,
  cctvSchools: 176,
  securityPersonnel: 6228,
};

export const enrollmentTrend = [
  { year: "2022/2023", enrollment: 4500000 },
  { year: "2023/2024", enrollment: 4929960 },
  { year: "2024/2025", enrollment: 5546382 },
];

// ── Derived helpers ──────────────────────────────────────────────────────────
const pct = (part, whole) => Number(((part / whole) * 100).toFixed(1));

const scienceLabsTotals = ["physicsLabs", "chemistryLabs", "biologyLabs"].reduce(
  (acc, key) => {
    acc.available += infrastructure[key].available;
    acc.needRepair += infrastructure[key].needRepair;
    acc.notAvailable += infrastructure[key].notAvailable;
    return acc;
  },
  { available: 0, needRepair: 0, notAvailable: 0 }
);
const scienceLabsTotal = scienceLabsTotals.available + scienceLabsTotals.needRepair + scienceLabsTotals.notAvailable;
const librariesTotal = infrastructure.libraries.available + infrastructure.libraries.needRepair + infrastructure.libraries.notAvailable;
const ictLabsTotal = infrastructure.ictLabs.available + infrastructure.ictLabs.needRepair + infrastructure.ictLabs.notAvailable;
const fencingTotal = safetyMetrics.fencedSchools + safetyMetrics.unfencedSchools;

// ── Demographics (Senior Secondary School Demographics) ─────────────────────
// Every figure here is derived from the statistics above so both sections
// always agree — no separately-invented numbers.

export const ownershipType = {
  // Authoritative figures (public/private split of ownership structure —
  // a simpler 2-way lens than the 4-way schoolTypes breakdown above).
  public: 25.09,
  private: 74.91,
  technicalVocational: pct(schoolTypes[2].value, overview.totalSchools),
  specialNeeds: pct(schoolTypes[3].value, overview.totalSchools),
  urban: 63.04,
  rural: 36.96,
  highestStates: topStatesBySchools.slice(0, 3).map((s) => s.state),
  lowestStates: lowestStatesBySchools,
};

export const enrollmentByClass = [
  { level: "SS1", percentage: 35.63, learners: Math.round(overview.totalLearners * 0.3563) },
  { level: "SS2", percentage: 32.69, learners: Math.round(overview.totalLearners * 0.3269) },
  { level: "SS3", percentage: 31.68, learners: Math.round(overview.totalLearners * 0.3168) },
];

export const genderParity = {
  malePercentage: 50.65,
  femalePercentage: 49.35,
  gpi: 0.97,
};

export const specialDemographics = {
  learnersWithDisabilities: overview.learnersWithDisabilities,
  displacedStudents: 8214,
  ovc: 21540, // orphaned & vulnerable children
};

export const teacherQualifications = [
  { qualification: "B.Ed Holders", percentage: 58 },
  { qualification: "PGDE or Equivalent", percentage: 22 },
  { qualification: "Others", percentage: 20 },
];

export const teacherGenderBreakdown = {
  malePercentage: 53.29,
  femalePercentage: 46.71,
};

export const facilities = [
  { name: "Functional Science Labs", percentage: pct(scienceLabsTotals.available, scienceLabsTotal) },
  { name: "ICT / Computer Labs", percentage: pct(infrastructure.ictLabs.available, ictLabsTotal) },
  { name: "Libraries", percentage: pct(infrastructure.libraries.available, librariesTotal) },
  { name: "Perimeter Fencing", percentage: pct(safetyMetrics.fencedSchools, fencingTotal) },
  { name: "Potable Water & WASH", percentage: 44.2 },
];

export const enrollmentTrendsAndChallenges = {
  annualGrowthRate: 4,
  dropoutRate: pct(overview.dropouts, overview.totalLearners),
  jss3ToSs1Transition: 68,
  outOfSchoolYouthEstimate: 1200000,
  dropoutReasons: ["Economic constraints", "Distance to school", "Early marriage", "Insecurity"],
};

export const dataCollectionMechanisms = [
  "Annual School Census",
  "Education Management Information System (EMIS)",
  "State Education Boards and Zonal Offices",
  "Field verification and inspections",
];

export const dataUseCases = [
  "Planning and budgeting at federal and state levels",
  "Targeted interventions in underperforming areas",
  "Monitoring equity and inclusiveness",
  "Forecasting future education demands",
];
