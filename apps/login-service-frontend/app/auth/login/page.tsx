// app/auth/login/page.tsx
/* Login Page */

import { Suspense } from 'react'
import { LoginForm } from "@/components/auth/login-form-new"

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  )
}
