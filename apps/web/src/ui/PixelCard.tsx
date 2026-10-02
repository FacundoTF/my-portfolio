import type { HTMLAttributes } from "react";
import "./PixelCard.css";

/** Surface framed with the stepped pixel border. */
export function PixelCard({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={className ? `pixel-card ${className}` : "pixel-card"} />;
}
