"use client";
import Link from "next/link";
import { useVehiclePreview } from "./PreviewContext";
export default function VehicleLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const preview = useVehiclePreview();
  return (
    <Link
      href={preview ? "#" : href}
      className={className}
      aria-disabled={preview}
      onClick={preview ? (e) => e.preventDefault() : undefined}
    >
      {children}
    </Link>
  );
}
