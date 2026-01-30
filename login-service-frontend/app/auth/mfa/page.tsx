import { OtpValidation } from "@/components/auth/mfa-form"

export default function MfaPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <OtpValidation />
    </div>
  )
}

