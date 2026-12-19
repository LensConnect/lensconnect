import Image from "next/image";

type ShutterlyLogoProps = {
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
};

export function ShutterlyLogo({
  width = 154,
  height = 44,
  className,
  priority = false,
}: ShutterlyLogoProps) {
  return (
    <Image
      src="/logo.svg"
      alt="Shutterly"
      width={width}
      height={height}
      priority={priority}
      className={className}
    />
  );
}
