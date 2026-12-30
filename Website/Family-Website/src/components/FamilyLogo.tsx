export function FamilyLogo({ size = 36 }: { light?: boolean; size?: number }) {
  return (
    <div className="flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
      <img
        src="/logo.png"
        alt="Gift Project"
        style={{ width: size, height: size }}
        className="object-contain shrink-0"
      />
      <span className="text-base sm:text-lg font-bold tracking-tight text-[#17171C] dark:text-white truncate">
        Gift Project
      </span>
    </div>
  );
}
