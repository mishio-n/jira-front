import type { ReactNode } from "react";

type MetaRowProps = {
  label: ReactNode;
  children: ReactNode;
};

export function MetaRow({ label, children }: MetaRowProps) {
  return (
    <div className="meta-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
