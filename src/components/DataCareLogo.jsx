import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'

function DataCareLogo({ className = 'h-10 w-10' }) {
  const [imgFailed, setImgFailed] = useState(false)

  if (!imgFailed) {
    return (
      <img
        src="/logo-datacare-fix.png?v=3"
        alt="DataCare"
        width="40"
        height="40"
        fetchPriority="high"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-contain ${className}`}
      />
    )
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center text-[#00759E] dark:text-[#00B4F0] ${className}`}
    >
      <ShieldCheck className="h-6 w-6" aria-hidden="true" />
    </span>
  )
}

export default DataCareLogo
