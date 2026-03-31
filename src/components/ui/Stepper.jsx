export default function Stepper({ steps, currentStep }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-8">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep
        const isCurrent = index === currentStep
        return (
          <div key={index} className="flex items-center">
            <div className="flex flex-col items-center">
              <div className={`
                w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all
                ${isCompleted
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : isCurrent
                    ? 'border-primary-600 text-primary-600 dark:text-primary-400 bg-white dark:bg-gray-900'
                    : 'border-gray-300 dark:border-gray-600 text-gray-400 bg-white dark:bg-gray-900'
                }
              `}>
                {isCompleted ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              <span className={`mt-1.5 text-xs font-medium hidden sm:block ${isCurrent ? 'text-primary-600 dark:text-primary-400' : 'text-gray-400'}`}>
                {step}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`h-0.5 w-12 sm:w-20 mx-1 mb-4 transition-colors ${isCompleted ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}
