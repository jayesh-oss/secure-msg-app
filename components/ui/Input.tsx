import * as React from "react"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', type, label, error, ...props }, ref) => {
    return (
      <div className="w-full relative flex flex-col gap-1.5">
        {label && (
          <label className="text-sm font-medium text-gray-300 ml-1">
            {label}
          </label>
        )}
        <input
          type={type}
          className={`
            flex h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white
            ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium 
            placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
            focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50
            transition-all duration-200 backdrop-blur-sm
            ${error ? 'border-red-500/50 focus-visible:ring-red-500' : ''}
            ${className}
          `}
          ref={ref}
          {...props}
        />
        {error && (
          <p className="text-xs text-red-400 mt-1 ml-1 animate-slide-up origin-top">
            {error}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
