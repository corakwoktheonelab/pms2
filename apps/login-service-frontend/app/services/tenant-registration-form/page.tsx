"use client"

import { Suspense } from "react"
import { TenantRegistrationForm } from "./components/tenant-registration-form"

export default function TenantRegistrationFormPage() {
  return (
    <main className="min-h-screen bg-background py-8 px-4">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading registration form...</div>}>
        <TenantRegistrationForm />
      </Suspense>
    </main>
  )
}
