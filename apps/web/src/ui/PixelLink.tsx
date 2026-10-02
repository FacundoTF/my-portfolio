import type { AnchorHTMLAttributes } from "react";
import "./PixelButton.css";

interface PixelLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** The accent fill marks the main action. */
  variant?: "primary" | "secondary";
}

/** Anchor that looks like a `PixelButton`; use it for navigation, a button for actions. */
export function PixelLink({ variant = "secondary", className, ...props }: PixelLinkProps) {
  const classes = ["pixel-button", "pixel-button--link"];
  if (variant === "primary") classes.push("pixel-button--primary");
  if (className) classes.push(className);
  return <a {...props} className={classes.join(" ")} />;
}
