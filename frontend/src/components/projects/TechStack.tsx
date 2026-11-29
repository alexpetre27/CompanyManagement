export function TechStack({ technologies }: { technologies: string[] }) {
  if (!technologies || technologies.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="mb-2.5 text-sm font-semibold text-slate-500">Tech stack</h3>
      <div className="flex flex-wrap gap-2">
        {Array.from(new Set(technologies)).map((tech) => (
          <span key={tech} className="rounded-md bg-slate-100 px-2.5 py-1 text-sm font-medium text-slate-700">
            {tech}
          </span>
        ))}
      </div>
    </div>
  );
}
