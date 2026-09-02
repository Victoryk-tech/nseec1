"use client";
import { ResponsiveContainer } from "recharts";
import SectionCard from "./SectionCard";

/**
 * SectionCard pre-wired with a ResponsiveContainer — pass any single
 * recharts chart element as `children`. Cuts the repeated
 * "white card + title + ResponsiveContainer" boilerplate every chart on
 * these pages would otherwise need.
 */
export default function ChartCard({ title, description, height = 340, children, delay = 0 }) {
  return (
    <SectionCard title={title} description={description} delay={delay}>
      <ResponsiveContainer width="100%" height={height}>
        {children}
      </ResponsiveContainer>
    </SectionCard>
  );
}
