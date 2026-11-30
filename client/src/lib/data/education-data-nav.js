import {
  Target, School, Users, UserCheck, Building, Building2, Shield, TrendingUp, BarChart3,
} from "lucide-react";

// Single source of truth for the Education Data sub-navigation — consumed
// by both Navbar.jsx (nested flyout menu) and each page's <SubTabsNav/>,
// so the route list only ever lives in one place.

export const STATISTICS_NAV_ITEMS = [
  { label: "Overview", path: "/education-data/statistics", icon: Target },
  { label: "School Distribution", path: "/education-data/statistics/school-distribution", icon: School },
  { label: "Student Enrollment", path: "/education-data/statistics/student-enrollment", icon: Users },
  { label: "Teaching Staff", path: "/education-data/statistics/teaching-staff", icon: UserCheck },
  { label: "Infrastructure", path: "/education-data/statistics/infrastructure", icon: Building },
  { label: "Safety & Security", path: "/education-data/statistics/safety-security", icon: Shield },
  { label: "Trends & Analysis", path: "/education-data/statistics/trends-analysis", icon: TrendingUp },
];

export const DEMOGRAPHICS_NAV_ITEMS = [
  { label: "Overview", path: "/education-data/demographics", icon: BarChart3 },
  { label: "Ownership & Type", path: "/education-data/demographics/ownership-type", icon: Building2 },
  { label: "Student Enrollment", path: "/education-data/demographics/enrollment", icon: Users },
  { label: "Teachers & Staff", path: "/education-data/demographics/teachers-staff", icon: UserCheck },
  { label: "Facilities & Infrastructure", path: "/education-data/demographics/facilities", icon: Building },
  { label: "Enrollment Trends", path: "/education-data/demographics/trends", icon: TrendingUp },
  { label: "Schools Directory", path: "/education-data/demographics/schools-directory", icon: School },
];
