"use client";

import { useState } from "react";

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
};

/** Password input with a compact Show/Hide toggle. */
export default function PasswordField({ id, label, value, onChange, autoComplete, placeholder, required, minLength }: Props) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-700" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          className="w-full rounded-lg border border-slate-300 py-2.5 pl-3 pr-16 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 h-7 -translate-y-1/2 rounded-md bg-slate-100 px-2 text-[11px] font-bold text-slate-700"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
