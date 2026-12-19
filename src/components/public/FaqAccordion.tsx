'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqItem {
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#EAE6EE] overflow-hidden rounded-none border border-[#EAE6EE] bg-white shadow-2xs">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.question} className={isOpen ? 'bg-[#FAF9FC]' : 'bg-white'}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[#FAF9FC] sm:px-6 sm:py-5"
              aria-expanded={isOpen}
            >
              <span className="font-heading text-lg font-normal text-[#2D2338] sm:text-xl">
                {item.question}
              </span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                  isOpen
                    ? 'border-[#2D2338]/40 bg-transparent text-[#2D2338]'
                    : 'border-[#2D2338]/20 bg-transparent text-[#2D2338]'
                }`}
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 text-sm leading-relaxed text-[#5C5466] sm:px-6 sm:pb-5">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
