import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface BreadcrumbEntry {
  name: string;
  url?: string;
}

interface SeoBreadcrumbProps {
  items: BreadcrumbEntry[];
  className?: string;
}

/**
 * Visible semantic breadcrumb matching JSON-LD BreadcrumbList.
 * Uses real <a href="..."> links so Googlebot discovers internal paths cleanly.
 */
export const SeoBreadcrumb: React.FC<SeoBreadcrumbProps> = ({ items, className = '' }) => {
  const navigate = useNavigate();

  if (!items || items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-1.5 text-xs text-slate-400 ${className}`}
    >
      <ol className="flex flex-wrap items-center gap-1.5 list-none p-0 m-0">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.name}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
              {item.url && !isLast ? (
                <a
                  href={item.url}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.url!);
                  }}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap"
                >
                  {idx === 0 && <Home className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.name}</span>
                </a>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className="text-pink-300 font-medium truncate max-w-[220px] sm:max-w-[360px]"
                >
                  {item.name}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
