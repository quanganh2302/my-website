import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";

/* Dropdown tùy biến thay cho <select> native — vì popup <option> do OS vẽ
   (highlight xanh) không style được theo crimson theme. Giữ nguyên dáng pill
   của trigger cũ; danh sách mở ra dùng surface tối + highlight crimson.
   Props: options [{id,label}], value, onChange(id), disabled. */
export default function MethodSelect({ options, value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const rootRef = useRef(null);
  const selected = options.find((o) => o.id === value);

  // Đóng khi bấm ra ngoài.
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  // Mỗi lần mở: đưa con trỏ active về đúng mục đang chọn.
  useEffect(() => {
    if (open) {
      const i = options.findIndex((o) => o.id === value);
      setActiveIdx(i < 0 ? 0 : i);
    }
  }, [open, value, options]);

  const choose = (id) => {
    onChange(id);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(options[activeIdx].id);
    }
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "w-full appearance-none px-10 py-2 rounded-full border bg-secondary text-secondary-foreground text-sm font-medium text-center cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-40 disabled:cursor-not-allowed",
          open ? "border-primary" : "border-border hover:border-primary"
        )}
      >
        {selected?.label}
      </button>

      <ChevronDown
        size={18}
        className={cn(
          "pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-transform",
          open && "rotate-180"
        )}
      />

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-border bg-secondary p-1 shadow-xl shadow-black/50"
        >
          {options.map((o, i) => {
            const isSel = o.id === value;
            const isActive = i === activeIdx;
            return (
              <li
                key={o.id}
                role="option"
                aria-selected={isSel}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => choose(o.id)}
                className={cn(
                  "relative flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium cursor-pointer transition-colors",
                  isActive ? "bg-primary/15" : "",
                  isSel ? "text-primary" : "text-secondary-foreground"
                )}
              >
                {o.label}
                {isSel && (
                  <Check size={15} className="absolute right-4 text-primary" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
