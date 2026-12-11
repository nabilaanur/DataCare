import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'

function DataCareLogo({ className = 'h-11 w-11' }) {
  const [imgFailed, setImgFailed] = useState(false)

  if (!imgFailed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0B1222] p-1.5 shadow-sm shadow-[#0D9488]/20 ring-1 ring-[#0D9488]/30 transition-transform duration-150 group-hover:scale-[1.03] group-hover:ring-[#2563EB]/50 ${className}`}
      >
        <img
          src="/logo-datacare-fix.png"
          alt="DataCare"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain drop-shadow-[0_0_6px_rgba(13,148,136,0.35)]"
        />
      </div>
    )
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0D9488] to-[#2563EB] text-white shadow-sm shadow-teal-950/40 ring-1 ring-white/15 transition-transform duration-150 group-hover:scale-[1.03] ${className}`}
    >
      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
    </div>
  )
}

export default DataCareLogo
