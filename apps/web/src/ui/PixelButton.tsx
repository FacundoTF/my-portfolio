import type { ButtonHTMLAttributes } from "react";
import "./PixelButton.css";

/** Plain button with the stepped pixel frame; `aria-pressed` styles the on state. */
export function PixelButton({
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      type={type}
      className={className ? `pixel-button ${className}` : "pixel-button"}
    />
  );
}
