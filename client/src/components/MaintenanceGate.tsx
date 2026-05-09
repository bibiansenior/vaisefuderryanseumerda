import React from "react";

export default function MaintenanceGate({
  feature,
  children,
}: {
  feature?: string;
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
