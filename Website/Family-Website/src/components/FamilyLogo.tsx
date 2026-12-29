export function FamilyLogo({ size = 36 }: { light?: boolean; size?: number }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src="/logo.png"
        alt="Gift Project"
        style={{ width: size, height: size }}
        className="object-contain shrink-0"
      />
      <span className="text-lg font-bold tracking-tight text-[#17171C] dark:text-white">
        Gift Project
      </span>
    </div>
  );
}
