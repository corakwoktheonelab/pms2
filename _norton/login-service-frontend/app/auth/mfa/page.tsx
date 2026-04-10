import { Suspense } from "react"
import { OtpValidation } from "@/components/auth/mfa-form"

function MfaContent() {
  return <OtpValidation />
}

export default function MfaPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Suspense fallback={<div>Loading...</div>}>
        <MfaContent />
      </Suspense>
    </div>
  )
}

