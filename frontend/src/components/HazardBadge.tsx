interface HazardBadgeProps {
  pha: boolean;
  riskLevel?: "low" | "moderate" | "high" | "critical";
  riskIndex?: number;
}

export default function HazardBadge({ pha, riskLevel, riskIndex }: HazardBadgeProps) {
  const hazardous = pha || riskLevel === "high" || riskLevel === "critical";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        hazardous
          ? "bg-[var(--hazard)]/20 text-[var(--hazard)]"
          : "bg-[var(--safe)]/20 text-[var(--safe)]"
      }`}
    >
      {hazardous ? "Hazardous" : "Safe"}
      {riskIndex != null && (
        <span className="ml-1 opacity-80">(Risk {riskIndex})</span>
      )}
    </span>
  );
}
