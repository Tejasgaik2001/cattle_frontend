import * as React from "react"

import { cn } from "../../lib/utils"

function Input({ className, type, onWheel, onKeyDown, ...props }: React.ComponentProps<"input">) {
    const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
        if (type === "number") {
            e.currentTarget.blur()
        }
        onWheel?.(e)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (type === "number" && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
            e.preventDefault()
        }
        onKeyDown?.(e)
    }

    return (
        <input
            type={type}
            data-slot="input"
            onWheel={handleWheel}
            onKeyDown={handleKeyDown}
            className={cn(
                "flex h-9 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1 text-sm text-slate-900 dark:text-slate-50 shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50",
                className
            )}
            {...props}
        />
    )
}

export { Input }
