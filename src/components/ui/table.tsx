import { clsx } from "clsx";
import { Inbox } from "lucide-react";

export function Table({
  headers,
  children,
  empty,
  className,
}: {
  headers: React.ReactNode[];
  children: React.ReactNode;
  empty?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("overflow-x-auto", className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            {headers.map((h, i) => (
              <th
                key={i}
                className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
      {empty && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Inbox className="w-10 h-10 mb-3" />
          <p className="text-sm">{empty}</p>
        </div>
      )}
    </div>
  );
}

export function Td({
  children,
  className,
  strong,
}: {
  children: React.ReactNode;
  className?: string;
  strong?: boolean;
}) {
  return (
    <td className={clsx("px-5 py-4 whitespace-nowrap", className)}>
      <span className={clsx(strong ? "text-[#1A1F3A] font-semibold" : "text-gray-600")}>
        {children}
      </span>
    </td>
  );
}
