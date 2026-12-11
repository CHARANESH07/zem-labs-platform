import { clsx } from "clsx";

export function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
      {children}
    </label>
  );
}

export function Input({
  invalid,
  className,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={clsx(
        "block w-full pl-4 pr-4 py-3 bg-white border rounded-xl text-sm transition-all placeholder:text-gray-400 text-[#1A1F3A]",
        invalid ? "border-[#EF4444] focus:ring-4 focus:ring-red-500/5" : "border-gray-200 focus:ring-4 focus:ring-blue-500/5",
        "focus:outline-none focus:border-[#0066FF]",
        className
      )}
      {...rest}
    />
  );
}

export function TextArea({
  className,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={clsx(
        "block w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm transition-all placeholder:text-gray-400 text-[#1A1F3A] focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/5",
        className
      )}
      {...rest}
    />
  );
}

export function Select({
  className,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={clsx(
        "block w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-[#1F2937] focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/5",
        className
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>
        {label}
        {required && <span className="text-[#EF4444]"> *</span>}
      </Label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-gray-400">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-[#EF4444]">{error}</p>}
    </div>
  );
}
