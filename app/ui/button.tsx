import type { ComponentProps } from "react";

const styles = {
  main: "bg-teal-800 text-white hover:bg-teal-900",
  plain: "border border-slate-300 bg-white text-slate-800 hover:border-slate-400",
};

type ButtonProps = ComponentProps<"button"> & { look?: keyof typeof styles };

export function Button({ look = "main", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 ${styles[look]} ${className}`}
      {...props}
    />
  );
}

export const inputStyle =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 sm:text-sm";
