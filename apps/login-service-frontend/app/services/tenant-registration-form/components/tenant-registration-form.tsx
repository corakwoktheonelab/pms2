"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { Building2, AlertTriangle, Eye, EyeOff, Loader2, CheckCircle2, XCircle, Globe, Clock, Mail, FileCheck, ArrowLeft } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { type Locale, locales, useTranslation, translations } from "../lib/i18n"
import { useAuth } from "@/hooks/useAuth"
import { redirectToOsFrontend } from "@/lib/os-frontend-redirect"

const countries = [
  { value: "TW", label: "Taiwan / 台灣" },
  { value: "HK", label: "Hong Kong / 香港" },
  { value: "SG", label: "Singapore / 新加坡" },
  { value: "JP", label: "Japan / 日本" },
  { value: "US", label: "United States / 美國" },
  { value: "CN", label: "China / 中國" },
  { value: "VN", label: "Vietnam / 越南" },
  { value: "IN", label: "India / 印度" },
]

const defaultFormData = {
  companyNameEn: "",
  companyNameZh: "",
  companyCode: "",
  ubn: "",
  primaryDomain: "",
  country: "TW",
  contactPersonName: "",
  contactPosition: "",
  contactTelephone: "",
  officeExt: "",
  mobilePhone: "",
  contactEmail: "",
  registeredAddress: "",
  website: "",
  plan: "starter",
  numberOfUsers: "10",
  subscriptionPeriod: "1",
  storageQuota: "100",
  limsCore: true,
  projectManagement: true,
  dms: false,
  ems: false,
  sms: false,
  testSuite: false,
  dbArchitecture: "standard",
  externalDb2: false,
  externalMssql: false,
  externalOracle: false,
  externalOther: false,
  externalOtherSpecify: "",
  pgOwnership: "provider",
  pgVersion: "18",
  pgConnectionString: "",
  providerDbHost: "",
  providerDbPort: "",
  providerDatabaseName: "",
  providerTenantSeq: "",
  pgOwnershipConfirmed: false,
  pricingAcknowledged: false,
}

type ValidationStatus = "idle" | "testing" | "success" | "error"

type ValidationChecks = {
  hostAccessible?: boolean
  portAvailable?: boolean
  databaseNameAvailable?: boolean
}

function maskConnectionString(connStr: string): string {
  const regex = /^(postgres(?:ql)?:\/\/[^:]+:)([^@]+)(@.+)$/
  const match = connStr.match(regex)
  if (match) {
    return `${match[1]}${"•".repeat(match[2].length)}${match[3]}`
  }
  return connStr
}

function sanitizeHostInput(value: string): string {
  const raw = String(value ?? "").trim()
  if (!raw) return ""

  try {
    if (raw.includes("://")) {
      return new URL(raw).hostname || raw
    }
  } catch {
    // Fall through to the plain-host cleanup below.
  }

  return raw.replace(/\/.*$/, "")
}

function getSystemAssignedProviderDbHost(): string {
  const envDefault = sanitizeHostInput(process.env.NEXT_PUBLIC_PROVIDER_DB_HOST_DEFAULT ?? "")
  if (envDefault) return envDefault
  return ""
}

function getSystemAssignedProviderDbPort(): string {
  const raw = String(process.env.NEXT_PUBLIC_PROVIDER_DB_PORT_DEFAULT ?? "").trim()
  if (!raw) return ""
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 65535 ? String(parsed) : ""
}

function BilingualLabel({
  primary,
  secondary,
  required = false,
  htmlFor,
  className = "",
}: {
  primary: string
  secondary?: string
  required?: boolean
  htmlFor?: string
  className?: string
}) {
  return (
    <Label htmlFor={htmlFor} className={className}>
      <span className="flex items-center gap-1">
        {primary}
        {required && <span className="text-destructive">*</span>}
      </span>
      {secondary && <span className="block text-sm font-normal text-muted-foreground">{secondary}</span>}
    </Label>
  )
}

export function TenantRegistrationForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading: isAuthLoading, isAuthenticated, requireAuth } = useAuth()
  const [step, setStep] = useState(1)
  const [locale, setLocale] = useState<Locale>("en")
  const [showConnectionString, setShowConnectionString] = useState(false)
  const [connectionTestStatus, setConnectionTestStatus] = useState<ValidationStatus>("idle")
  const [connectionTestMessage, setConnectionTestMessage] = useState("")
  const [connectionValidationChecks, setConnectionValidationChecks] = useState<ValidationChecks | null>(null)
  const [submittedDate, setSubmittedDate] = useState<string>("")
  const [registrationId, setRegistrationId] = useState<string>("")
  const [submissionStatus, setSubmissionStatus] = useState<string>("pending")
  const [submissionOutcome, setSubmissionOutcome] = useState<"submitted" | "updated">("submitted")
  const [loadedExistingRecord, setLoadedExistingRecord] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")
  const [formData, setFormData] = useState({ ...defaultFormData })
  const [systemAssignedProviderDbHost, setSystemAssignedProviderDbHost] = useState("")
  const [systemAssignedProviderDbPort, setSystemAssignedProviderDbPort] = useState("")
  const requestIdFromQuery = searchParams.get("requestId")?.trim() || null
  const isEditEmailMode = searchParams.get("editEmail") === "1"
  const isCentralAdminEditMode = searchParams.get("edit") === "1" && user?.role === "central_admin"
  const isRequestEditMode = isEditEmailMode || isCentralAdminEditMode
  const isApprovalRequestEditMode = isRequestEditMode && Boolean(requestIdFromQuery)
  const isCompanyCodeLocked = isApprovalRequestEditMode && loadedExistingRecord

  const { t } = useTranslation(locale)

  const getSecondaryLabel = (enKey: keyof typeof translations.en) => {
    if (locale === "en") return undefined
    return translations.en[enKey]
  }

  const handleBackToAdminPage = () => {
    // When opened inside OS shell iframe, close this app window instead of doing
    // a local route transition inside login-service-frontend.
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          {
            type: "theone:shell",
            action: "window:close",
            payload: { appId: "tenant-registration-form" },
          },
          "*",
        )
        return
      }
    } catch {
      // Ignore and fall back to local routing.
    }

    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null
    const ticket = typeof window !== "undefined" ? localStorage.getItem("theone_auth_ticket_v1") : null
    const redirected = redirectToOsFrontend({
      token,
      ticket,
      email: user?.email,
      companyCode: user?.companyCode,
    })

    if (!redirected) {
      router.push("/auth/login")
    }
  }

  useEffect(() => {
    requireAuth()
  }, [requireAuth])

  useEffect(() => {
    const defaultHost = getSystemAssignedProviderDbHost()
    const defaultPort = getSystemAssignedProviderDbPort()

    if (defaultHost) {
      setSystemAssignedProviderDbHost(defaultHost)
    }
    if (defaultPort) {
      setSystemAssignedProviderDbPort(defaultPort)
    }

    if (!defaultHost && !defaultPort) return

    setFormData((prev) => ({
      ...prev,
      providerDbHost: prev.providerDbHost || defaultHost,
      providerDbPort: prev.providerDbPort || defaultPort,
    }))
  }, [])

  const normalizePlan = (value: unknown): "starter" | "professional" | "enterprise" => {
    const plan = String(value ?? "").trim().toLowerCase()
    if (plan === "professional") return "professional"
    if (plan === "enterprise") return "enterprise"
    return "starter"
  }

  const normalizeSubscriptionPeriod = (value: unknown): string => {
    const parsed = Number.parseInt(String(value ?? "1"), 10)
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 5) {
      return String(parsed)
    }
    return "1"
  }

  const normalizeNumberOfUsers = (value: unknown): string => {
    const parsed = Number.parseInt(String(value ?? "10"), 10)
    if (!Number.isFinite(parsed) || parsed <= 0) return "10"
    if (parsed >= 1000000) return "unlimited"
    const allowed = new Set([10, 25, 50, 100, 250, 500])
    return allowed.has(parsed) ? String(parsed) : "10"
  }

  const normalizeLocale = (value: unknown): Locale => {
    const raw = String(value ?? "").trim().toLowerCase()
    if (raw === "zh" || raw === "zh-tw") return "zh-TW"
    return "en"
  }

  const sanitizeBusinessAccountNumber = (value: string, country: string): string => {
    if (country === "TW") {
      return value.replace(/\D/g, "").slice(0, 8)
    }
    return value.replace(/[^A-Za-z0-9-]/g, "").slice(0, 50).toUpperCase()
  }

  const isBusinessAccountNumberValid = (): boolean => {
    const value = String(formData.ubn ?? "").trim()
    if (!value) return false
    if (formData.country === "TW") {
      return /^\d{8}$/.test(value)
    }
    return /^[A-Za-z0-9-]{5,50}$/.test(value)
  }

  const businessAccountHint = formData.country === "TW" ? t("ubnHintTw") : t("ubnHintGlobal")
  const businessAccountPlaceholder = formData.country === "TW" ? "12345678" : "US-12AB34"

  useEffect(() => {
    const hydrateLatestRequest = async () => {
      if (isAuthLoading) return

      if (!isAuthenticated || !user) {
        setIsInitializing(false)
        return
      }

      try {
        let latest: any = null

        if (requestIdFromQuery) {
          const response = await fetch(
            `/api/services/tenant-registry/approval-requests/${encodeURIComponent(requestIdFromQuery)}`,
            {
              method: "GET",
              cache: "no-store",
            },
          )
          const data = await response.json().catch(() => ({}))
          if (!response.ok || !data?.success) {
            throw new Error(data?.message || `Failed to load approval request (${response.status})`)
          }
          latest = data?.request ?? null
        } else if (user.role === "tenant_admin" && user.companyCode) {
          const params = new URLSearchParams({
            companyCode: user.companyCode,
            limit: "20",
          })
          const response = await fetch(`/api/services/tenant-registry?${params.toString()}`, {
            method: "GET",
            cache: "no-store",
          })
          const data = await response.json().catch(() => ({}))
          if (!response.ok || !data?.success) {
            throw new Error(data?.message || `Failed to load tenant registration (${response.status})`)
          }

          const requests = Array.isArray(data?.requests) ? data.requests : []
          latest =
            requests.find(
              (request: any) =>
                String(request?.companyCode ?? "")
                  .trim()
                  .toUpperCase() === String(user.companyCode ?? "").trim().toUpperCase(),
            ) ?? null
        }

        if (!latest?.payload) {
          return
        }

        const payload = latest.payload ?? {}
        const isSelfHosted = String(payload?.databaseHostingType ?? "")
          .trim()
          .toLowerCase() === "self-hosted"
        const coreServices = payload?.coreServices ?? {}
        const additionalServices = payload?.additionalServices ?? {}
        const connectionDetails = payload?.databaseConnectionDetails ?? {}
        const providerValidation = connectionDetails?.validationStatus ?? connectionDetails?.providerChecks ?? null
        const providerValidationPassed = Boolean(
          !isSelfHosted &&
            providerValidation &&
            providerValidation.hostAccessible &&
            providerValidation.portAvailable &&
            providerValidation.databaseNameAvailable,
        )
        const connectionVerified = Boolean(connectionDetails?.connectionVerified ?? providerValidationPassed)

        setFormData((prev) => ({
          ...prev,
          companyNameEn: String(payload?.companyNameEn ?? ""),
          companyNameZh: String(payload?.companyNameZh ?? ""),
          companyCode: String(payload?.companyCode ?? latest?.companyCode ?? "").toUpperCase(),
          ubn: String(payload?.businessAccountNumber ?? ""),
          primaryDomain: String(payload?.primaryDomainName ?? ""),
          country: String(payload?.countryRegion ?? "TW"),
          contactPersonName: String(payload?.contactPersonName ?? ""),
          contactPosition: String(payload?.contactPosition ?? ""),
          contactTelephone: String(payload?.telephoneNumber ?? payload?.officePhone ?? payload?.office_phone ?? ""),
          officeExt: String(payload?.officeExt ?? payload?.office_ext ?? ""),
          mobilePhone: String(payload?.mobilePhone ?? payload?.mobile_phone ?? ""),
          contactEmail: String(payload?.contactEmail ?? ""),
          registeredAddress: String(payload?.registeredAddress ?? ""),
          website: String(payload?.website ?? ""),
          plan: normalizePlan(payload?.registrationPlan),
          numberOfUsers: normalizeNumberOfUsers(payload?.numberOfAuthorizedAccounts),
          subscriptionPeriod: normalizeSubscriptionPeriod(payload?.subscriptionPeriod),
          limsCore: Boolean(coreServices?.basicWorkflowManagementSystem ?? true),
          projectManagement: Boolean(coreServices?.projectManagementSystem ?? true),
          dms: Boolean(additionalServices?.documentManagementSystem),
          ems: Boolean(additionalServices?.equipmentManagementSystem),
          sms: Boolean(additionalServices?.sampleManagementSystem),
          testSuite: Boolean(additionalServices?.testSuiteManagementSystem),
          pgOwnership: isSelfHosted ? "client" : "provider",
          pgVersion: String(connectionDetails?.pgVersion ?? payload?.pgVersion ?? "18"),
          pgConnectionString: String(connectionDetails?.connectionString ?? ""),
          providerDbHost:
            sanitizeHostInput(
              String(
                connectionDetails?.host ??
                  connectionDetails?.dbHost ??
                  payload?.providerDbHost ??
                  payload?.dbHost ??
                  "",
              ),
            ) || prev.providerDbHost,
          providerDbPort: String(
            connectionDetails?.port ??
              connectionDetails?.dbPort ??
              payload?.providerDbPort ??
              payload?.dbPort ??
              prev.providerDbPort ??
              "",
          ),
          providerDatabaseName: String(
            connectionDetails?.databaseName ??
              connectionDetails?.dbName ??
              payload?.providerDatabaseName ??
              payload?.dbName ??
              "",
          ),
          providerTenantSeq: String(
            connectionDetails?.tenantSeq ?? payload?.providerTenantSeq ?? payload?.tenantSeq ?? "",
          ),
          pgOwnershipConfirmed: true,
          pricingAcknowledged: true,
        }))

        setConnectionTestStatus(connectionVerified ? "success" : "idle")
        setConnectionTestMessage(
          connectionVerified
            ? isSelfHosted
              ? t("connectionSuccess")
              : t("providerValidationSuccess")
            : "",
        )
        setConnectionValidationChecks(providerValidation)

        setLocale(normalizeLocale(payload?.preferredLanguage))
        setLoadedExistingRecord(true)
        setRegistrationId(String(latest?.id ?? ""))
        setSubmissionStatus(String(latest?.status ?? "pending").toLowerCase())
        setSubmittedDate(
          latest?.createdAt
            ? new Date(latest.createdAt).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0],
        )

      } catch (error: any) {
        setSubmitError(error?.message || "Failed to load existing tenant registration")
      } finally {
        setIsInitializing(false)
      }
    }

    hydrateLatestRequest()
  }, [isAuthLoading, isAuthenticated, user?.role, user?.companyCode, requestIdFromQuery])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError("")

    if (!isBusinessAccountNumberValid()) {
      setSubmitError(
        formData.country === "TW"
          ? "For Taiwan incorporation, Business Account Number must be exactly 8 digits."
          : "Business Account Number must be 5-50 characters (letters, numbers, hyphen).",
      )
      return
    }

    const isSelfHosted = formData.pgOwnership === "client"
    const connectionString = formData.pgConnectionString.trim()
    const providerDbHost = sanitizeHostInput(formData.providerDbHost || systemAssignedProviderDbHost)
    const providerDatabaseName = formData.providerDatabaseName.trim()
    const providerDbPort = Number.parseInt(formData.providerDbPort || "5432", 10)
    const providerTenantSeq = Number.parseInt(formData.providerTenantSeq || "", 10)

    if (isSelfHosted && !connectionString) {
      setSubmitError("Please fill in PostgreSQL connection string before submitting.")
      return
    }

    if (!isSelfHosted && (!providerDbHost || !Number.isFinite(providerDbPort))) {
      setSubmitError("Please provide database host and port before submitting.")
      return
    }

    if (connectionTestStatus !== "success") {
      setSubmitError(
        isSelfHosted
          ? "Please test and verify the PostgreSQL connection before submitting."
          : "Please validate the service-provider database target before submitting.",
      )
      return
    }

    setIsSubmitting(true)
    const normalizedUsers = formData.numberOfUsers === "unlimited" ? "1000000" : formData.numberOfUsers
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null

    const payload = {
      companyNameEn: formData.companyNameEn,
      companyNameZh: formData.companyNameZh,
      companyCode: formData.companyCode,
      ubn: formData.ubn,
      primaryDomain: formData.primaryDomain,
      country: formData.country,
      contactPersonName: formData.contactPersonName,
      contactPosition: formData.contactPosition || undefined,
      contactTelephone: formData.contactTelephone,
      officePhone: formData.contactTelephone || undefined,
      officeExt: formData.officeExt || undefined,
      mobilePhone: formData.mobilePhone || undefined,
      contactEmail: formData.contactEmail,
      email: formData.contactEmail,
      registeredAddress: formData.registeredAddress,
      website: formData.website || undefined,
      plan: formData.plan,
      subscriptionPeriod: formData.subscriptionPeriod,
      numberOfUsers: normalizedUsers,
      coreServices: {
        projectManagementSystem: true,
        basicWorkflowManagementSystem: true,
      },
      additionalServices: {
        documentManagementSystem: formData.dms,
        equipmentManagementSystem: formData.ems,
        sampleManagementSystem: formData.sms,
        testSuiteManagementSystem: formData.testSuite,
        customizeWorkflowManagementSystem: false,
      },
      pgOwnership: formData.pgOwnership,
      databaseHostingType: isSelfHosted ? "self-hosted" : "service-provider",
      databaseConnectionDetails: isSelfHosted
        ? {
            connectionString,
            pgVersion: formData.pgVersion,
            connectionVerified: true,
          }
        : {
            host: providerDbHost,
            port: providerDbPort,
            tenantSeq: Number.isFinite(providerTenantSeq) ? providerTenantSeq : undefined,
            databaseName: providerDatabaseName || undefined,
            pgVersion: formData.pgVersion,
            connectionVerified: true,
            validationStatus: connectionValidationChecks ?? undefined,
          },
      tenantSeq: !isSelfHosted && Number.isFinite(providerTenantSeq) ? providerTenantSeq : undefined,
      preferredLanguage: locale,
      createLoginAccount: false,
    }

    try {
      const response = await fetch(
        isApprovalRequestEditMode
          ? `/api/services/tenant-registry/approval-requests/${encodeURIComponent(requestIdFromQuery!)}`
          : "/api/services/tenant-registry",
        {
          method: isApprovalRequestEditMode ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        },
      )

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          data?.message ||
            (isApprovalRequestEditMode
              ? "Registration update failed"
              : "Registration submission failed"),
        )
      }

      const today = new Date().toISOString().split("T")[0]
      if (isApprovalRequestEditMode) {
        setSubmissionOutcome("updated")
        setSubmittedDate((current) => current || today)
      } else {
        setSubmissionOutcome("submitted")
        setSubmittedDate(today)
      }
      setRegistrationId(
        data?.registrationRequest?.id ?? data?.registrationId ?? data?.tenant?.id ?? data?.license?.id ?? "",
      )
      setSubmissionStatus(
        String(data?.registrationRequest?.status ?? data?.request?.status ?? "pending").toLowerCase(),
      )
      setLoadedExistingRecord(true)
      setStep(3)
    } catch (error: any) {
      setSubmitError(
        error?.message ||
          (isApprovalRequestEditMode
            ? "Registration update failed"
            : "Registration submission failed"),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (field: string, value: string | boolean) => {
    const normalizedValue =
      field === "providerDbHost" && typeof value === "string" ? sanitizeHostInput(value) : value

    setFormData((prev) => ({ ...prev, [field]: normalizedValue }))
    if (
      field === "pgConnectionString" ||
      field === "providerDbHost" ||
      field === "providerDbPort" ||
      field === "pgOwnership"
    ) {
      setConnectionTestStatus("idle")
      setConnectionTestMessage("")
      setConnectionValidationChecks(null)
    }
  }

  const handleTestConnection = async () => {
    const isSelfHosted = formData.pgOwnership === "client"
    if (isSelfHosted && !formData.pgConnectionString.trim()) return
    const providerDbHost = sanitizeHostInput(formData.providerDbHost || systemAssignedProviderDbHost)
    if (!isSelfHosted && (!providerDbHost || !formData.providerDbPort.trim())) return

    setConnectionTestStatus("testing")
    setConnectionTestMessage("")
    setConnectionValidationChecks(null)

    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null
      const res = await fetch("/api/services/tenant-registry/database-validation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          companyCode: formData.companyCode,
          pgOwnership: formData.pgOwnership,
          databaseHostingType: isSelfHosted ? "self-hosted" : "service-provider",
          databaseConnectionDetails: isSelfHosted
            ? {
                connectionString: formData.pgConnectionString.trim(),
                pgVersion: formData.pgVersion,
              }
            : {
                host: providerDbHost,
                port: Number.parseInt(formData.providerDbPort || "5432", 10),
                tenantSeq: formData.providerTenantSeq ? Number.parseInt(formData.providerTenantSeq, 10) : undefined,
                databaseName: formData.providerDatabaseName.trim() || undefined,
                pgVersion: formData.pgVersion,
              },
        }),
      })

      const data = await res.json().catch(() => ({}))
      setConnectionValidationChecks(data?.checks ?? null)
      setConnectionTestMessage(data?.message || data?.errorDetails || "")
      setConnectionTestStatus(res.ok && data?.success ? "success" : "error")
      if (!isSelfHosted) {
        setFormData((prev) => ({
          ...prev,
          providerDatabaseName: String(data?.databaseName ?? prev.providerDatabaseName ?? ""),
          providerTenantSeq: String(data?.tenantSeq ?? prev.providerTenantSeq ?? ""),
        }))
      }
    } catch (error: any) {
      setConnectionTestStatus("error")
      setConnectionTestMessage(error?.message || "Validation failed")
    }
  }

  const isSubmitDisabled = () => {
    if (
      loadedExistingRecord &&
      (submissionStatus === "pending" || submissionStatus === "approved") &&
      !isRequestEditMode
    ) {
      return true
    }
    if (formData.pgOwnership === "client") {
      if (!formData.pgConnectionString.trim()) {
        return true
      }
      return connectionTestStatus !== "success"
    }
    if (!sanitizeHostInput(formData.providerDbHost || systemAssignedProviderDbHost) || !formData.providerDbPort.trim()) {
      return true
    }
    return connectionTestStatus !== "success"
  }

  const getSubmitBlockReason = () => {
    if (
      loadedExistingRecord &&
      (submissionStatus === "pending" || submissionStatus === "approved") &&
      !isRequestEditMode
    ) {
      return `Latest registration is already ${submissionStatus}. Submit is disabled.`
    }
    if (formData.pgOwnership === "client" && !formData.pgConnectionString.trim()) {
      return "Please fill in PostgreSQL connection string before submitting."
    }
    if (formData.pgOwnership === "client" && connectionTestStatus !== "success") {
      return "Please test and verify the PostgreSQL connection before submitting."
    }
    if (
      formData.pgOwnership !== "client" &&
      (!sanitizeHostInput(formData.providerDbHost || systemAssignedProviderDbHost) || !formData.providerDbPort.trim())
    ) {
      return "Please provide database host and port before submitting."
    }
    if (formData.pgOwnership !== "client" && connectionTestStatus !== "success") {
      return "Please validate the service-provider database target before submitting."
    }
    return ""
  }

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault()
    setStep(2)
  }

  const handleBack = () => {
    setStep(1)
  }

  const statusBadgeConfig = (() => {
    if (submissionStatus === "approved") {
      return {
        text: "approved",
        className: "bg-emerald-100 text-emerald-800",
      }
    }
    if (submissionStatus === "rejected") {
      return {
        text: "rejected",
        className: "bg-red-100 text-red-800",
      }
    }
    return {
      text: t("pendingReview"),
      className: "bg-amber-100 text-amber-800",
    }
  })()

  if (isAuthLoading || isInitializing) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardContent className="py-10 text-center text-muted-foreground">Loading tenant registration form...</CardContent>
      </Card>
    )
  }

  const registrationPlans = [
    {
      id: "starter",
      name: t("starter"),
      features: [t("starterFeature1"), t("starterFeature2"), t("starterFeature3")],
    },
    {
      id: "professional",
      name: t("professional"),
      features: [t("professionalFeature1"), t("professionalFeature2"), t("professionalFeature3")],
    },
    {
      id: "enterprise",
      name: t("enterprise"),
      features: [t("enterpriseFeature1"), t("enterpriseFeature2"), t("enterpriseFeature3")],
    },
  ]
  const isSelfHosted = formData.pgOwnership === "client"
  const successTitle =
    submissionOutcome === "updated" ? t("registrationUpdated") : t("registrationSubmitted")
  const successSecondaryLabel =
    submissionOutcome === "updated"
      ? getSecondaryLabel("registrationUpdated")
      : getSecondaryLabel("registrationSubmitted")
  const successMessage =
    submissionOutcome === "updated" ? t("updatedMessage") : t("submittedMessage")
  const successSecondaryMessage =
    submissionOutcome === "updated"
      ? translations.en.updatedMessage
      : translations.en.submittedMessage

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </div>
            <CardTitle className="text-2xl">
              {step === 1
                ? t("companyInformation")
                : step === 2
                  ? t("registrationPlan")
                  : successTitle}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <Select value={locale} onValueChange={(value) => setLocale(value as Locale)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {locales.map((loc) => (
                  <SelectItem key={loc.value} value={loc.value}>
                    {loc.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loadedExistingRecord && step !== 3 && (
            <Alert variant="default" className="mb-4 border-blue-200 bg-blue-50">
              <AlertDescription className="text-blue-700">
              {isEditEmailMode
                ? "Loaded pending request for email correction. Update the contact email and save changes."
                : isCentralAdminEditMode
                  ? "Loaded pending request for central-admin editing. Update the registration details and save changes."
                : "Loaded your latest tenant registration request for review."}
              </AlertDescription>
            </Alert>
        )}
        {step === 1 && (
          <form onSubmit={handleNext} className="space-y-6">
            {/* Company Legal Name (English) */}
            <div className="space-y-2">
              <BilingualLabel
                primary={t("companyNameEn")}
                secondary={locale !== "en" ? "Company Legal Name (English)" : undefined}
                required
                htmlFor="companyNameEn"
              />
              <Input
                id="companyNameEn"
                value={formData.companyNameEn}
                onChange={(e) => handleChange("companyNameEn", e.target.value)}
                placeholder="ABC Corporation Limited"
                required
              />
            </div>

            {/* Company Legal Name (Local) */}
            <div className="space-y-2">
              <BilingualLabel
                primary={t("companyNameZh")}
                secondary={locale !== "en" ? "Company Local Name" : undefined}
                htmlFor="companyNameZh"
              />
              <Input
                id="companyNameZh"
                value={formData.companyNameZh}
                onChange={(e) => handleChange("companyNameZh", e.target.value)}
                placeholder="範例股份有限公司"
              />
            </div>

            {/* Company Code & UBN */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <BilingualLabel
                  primary={t("companyCode")}
                  secondary={locale !== "en" ? "Company Code" : undefined}
                  required
                  htmlFor="companyCode"
                />
                <Input
                  id="companyCode"
                  value={formData.companyCode}
                  onChange={(e) => handleChange("companyCode", e.target.value.toUpperCase())}
                  placeholder="ABCCORP"
                  maxLength={20}
                  disabled={isCompanyCodeLocked}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  {isCompanyCodeLocked ? t("companyCodeLockedHint") : t("companyCodeHint")}
                </p>
              </div>

              <div className="space-y-2">
                <BilingualLabel
                  primary={t("ubn")}
                  secondary={locale !== "en" ? "Business Account Number" : undefined}
                  required
                  htmlFor="ubn"
                />
                <Input
                  id="ubn"
                  value={formData.ubn}
                  onChange={(e) => {
                    handleChange("ubn", sanitizeBusinessAccountNumber(e.target.value, formData.country))
                  }}
                  placeholder={businessAccountPlaceholder}
                  maxLength={formData.country === "TW" ? 8 : 50}
                  inputMode={formData.country === "TW" ? "numeric" : "text"}
                  pattern={formData.country === "TW" ? "\\d{8}" : "[A-Za-z0-9-]{5,50}"}
                  required
                />
                <p className="text-xs text-muted-foreground">{businessAccountHint}</p>
              </div>
            </div>

            {/* Primary Domain Name */}
            <div className="space-y-2">
              <BilingualLabel
                primary={t("primaryDomain")}
                secondary={locale !== "en" ? "Primary Domain Name" : undefined}
                required
                htmlFor="primaryDomain"
              />
              <Input
                id="primaryDomain"
                value={formData.primaryDomain}
                onChange={(e) => {
                  const value = e.target.value.replace(/^(https?:\/\/)?(www\.)?/, "")
                  handleChange("primaryDomain", value)
                }}
                placeholder="example.com"
                required
              />
              <p className="text-xs text-muted-foreground">{t("primaryDomainHint")}</p>
            </div>

            {/* Incorporation Country */}
            <div className="space-y-2">
              <BilingualLabel
                primary={t("country")}
                secondary={locale !== "en" ? "Country/Region of Incorporation" : undefined}
                required
                htmlFor="country"
              />
              <Select
                value={formData.country}
                onValueChange={(value) => {
                  setFormData((prev) => ({
                    ...prev,
                    country: value,
                    ubn: sanitizeBusinessAccountNumber(String(prev.ubn ?? ""), value),
                  }))
                }}
              >
                <SelectTrigger id="country">
                  <SelectValue placeholder="Select country/Region" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.value} value={country.value}>
                      {country.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <BilingualLabel
                  primary={t("contactPersonName")}
                  secondary={locale !== "en" ? "Contact Person Name" : undefined}
                  required
                  htmlFor="contactPersonName"
                />
                <Input
                  id="contactPersonName"
                  value={formData.contactPersonName}
                  onChange={(e) => handleChange("contactPersonName", e.target.value)}
                  placeholder="張小明"
                  required
                />
              </div>

              <div className="space-y-2">
                <BilingualLabel
                  primary={t("contactPosition")}
                  secondary={locale !== "en" ? "Contact Position" : undefined}
                  htmlFor="contactPosition"
                />
                <Input
                  id="contactPosition"
                  value={formData.contactPosition}
                  onChange={(e) => handleChange("contactPosition", e.target.value)}
                  placeholder="General Manager"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <BilingualLabel
                  primary={t("contactTelephone")}
                  secondary={locale !== "en" ? "Telephone Number" : undefined}
                  required
                  htmlFor="contactTelephone"
                />
                <Input
                  id="contactTelephone"
                  type="tel"
                  value={formData.contactTelephone}
                  onChange={(e) => handleChange("contactTelephone", e.target.value)}
                  placeholder="+886-2-1234-5678"
                  required
                />
              </div>

              <div className="space-y-2">
                <BilingualLabel
                  primary={t("contactEmail")}
                  secondary={locale !== "en" ? "Email Address" : undefined}
                  required
                  htmlFor="contactEmail"
                />
                <Input
                  id="contactEmail"
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => handleChange("contactEmail", e.target.value)}
                  placeholder="contact@example.com"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <BilingualLabel
                  primary={t("officeExt")}
                  secondary={locale !== "en" ? "Office Extension" : undefined}
                  htmlFor="officeExt"
                />
                <Input
                  id="officeExt"
                  value={formData.officeExt}
                  onChange={(e) => handleChange("officeExt", e.target.value)}
                  placeholder="123"
                />
              </div>

              <div className="space-y-2">
                <BilingualLabel
                  primary={t("mobilePhone")}
                  secondary={locale !== "en" ? "Mobile Phone" : undefined}
                  htmlFor="mobilePhone"
                />
                <Input
                  id="mobilePhone"
                  type="tel"
                  value={formData.mobilePhone}
                  onChange={(e) => handleChange("mobilePhone", e.target.value)}
                  placeholder="+886-912-345-678"
                />
              </div>
            </div>

            {/* Registered Address */}
            <div className="space-y-2">
              <BilingualLabel
                primary={t("registeredAddress")}
                secondary={locale !== "en" ? "Registered Address" : undefined}
                required
                htmlFor="registeredAddress"
              />
              <Textarea
                id="registeredAddress"
                value={formData.registeredAddress}
                onChange={(e) => handleChange("registeredAddress", e.target.value)}
                placeholder="台北市信義區信義路五段7號"
                rows={2}
                required
              />
            </div>

            {/* Website (Optional) */}
            <div className="space-y-2">
              <BilingualLabel
                primary={t("website")}
                secondary={locale !== "en" ? "Website (Optional)" : undefined}
                htmlFor="website"
              />
              <Input
                id="website"
                type="text"
                value={formData.website}
                onChange={(e) => handleChange("website", e.target.value)}
                placeholder="https://www.example.com"
              />
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full" size="lg">
              {t("nextPage")}
            </Button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <BilingualLabel
                primary={t("registrationPlan")}
                secondary={locale !== "en" ? "Registration Plan" : undefined}
                required
              />

              <RadioGroup
                value={formData.plan}
                onValueChange={(value) => handleChange("plan", value)}
                className="space-y-4"
              >
                {registrationPlans.map((plan) => (
                  <div key={plan.id} className="relative">
                    <div className="flex items-start space-x-3 rounded-lg border p-4 hover:bg-accent transition-colors cursor-pointer">
                      <RadioGroupItem value={plan.id} id={plan.id} className="mt-1" />
                      <Label htmlFor={plan.id} className="flex-1 cursor-pointer space-y-2">
                        <div className="font-semibold text-base">{plan.name}</div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          {plan.features.map((feature, index) => (
                            <span key={index} className="flex items-center gap-1">
                              <span className="text-muted-foreground">•</span>
                              {feature}
                            </span>
                          ))}
                        </div>
                      </Label>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="pt-4 space-y-6 border-t">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <BilingualLabel
                    primary={t("subscriptionPeriod")}
                    secondary={locale !== "en" ? "Subscription Period" : undefined}
                    required
                    htmlFor="subscriptionPeriod"
                  />
                  <Select
                    value={formData.subscriptionPeriod}
                    onValueChange={(value) => handleChange("subscriptionPeriod", value)}
                  >
                    <SelectTrigger id="subscriptionPeriod">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">{t("year1")}</SelectItem>
                      <SelectItem value="2">{t("year2")}</SelectItem>
                      <SelectItem value="3">{t("year3")}</SelectItem>
                      <SelectItem value="4">{t("year4")}</SelectItem>
                      <SelectItem value="5">{t("year5")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <BilingualLabel
                    primary={t("numberOfUsers")}
                    secondary={locale !== "en" ? "Number of Authorized Account" : undefined}
                    required
                    htmlFor="numberOfUsers"
                  />
                  <Select
                    value={formData.numberOfUsers}
                    onValueChange={(value) => handleChange("numberOfUsers", value)}
                  >
                    <SelectTrigger id="numberOfUsers">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="25">25</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                      <SelectItem value="250">250</SelectItem>
                      <SelectItem value="500">500</SelectItem>
                      <SelectItem value="unlimited">{t("unlimited")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-4 border-t">
              <BilingualLabel
                primary={t("coreServices")}
                secondary={locale !== "en" ? "Core Services" : undefined}
                required
              />

              <div className="space-y-4">
                <div className="flex items-start space-x-3 p-3 rounded-lg border bg-muted/50">
                  <Checkbox id="limsCore" checked={formData.limsCore} disabled className="mt-1" />
                  <div className="flex-1">
                    <Label htmlFor="limsCore" className="font-medium cursor-not-allowed">
                      {t("limsCore")}
                    </Label>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>• {t("limsCoreFeature1")}</span>
                      <span>• {t("limsCoreFeature2")}</span>
                      <span>• {t("limsCoreFeature3")}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-start space-x-3 p-3 rounded-lg border bg-muted/50">
                  <Checkbox id="projectManagement" checked={formData.projectManagement} disabled className="mt-1" />
                  <div className="flex-1">
                    <Label htmlFor="projectManagement" className="font-medium cursor-not-allowed">
                      {t("projectManagement")}
                    </Label>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>• {t("projectManagementFeature1")}</span>
                      <span>• {t("projectManagementFeature2")}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-4 border-t">
              <BilingualLabel
                primary={t("additionalServices")}
                secondary={locale !== "en" ? "Additional Services" : undefined}
              />

              <div className="space-y-4">
                {/* DMS */}
                <div className="flex items-start space-x-3 p-4 rounded-lg border hover:bg-accent transition-colors cursor-pointer">
                  <Checkbox
                    id="dms"
                    checked={formData.dms}
                    onCheckedChange={(checked) => handleChange("dms", checked as boolean)}
                    className="mt-1"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                    <div>
                      <Label htmlFor="dms" className="font-medium cursor-pointer block">
                        {t("dms")}
                      </Label>
                      {locale !== "en" && <p className="text-sm text-muted-foreground">Document Management System</p>}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground md:justify-end">
                      <span>• {t("dmsFeature1")}</span>
                      <span>• {t("dmsFeature2")}</span>
                    </div>
                  </div>
                </div>

                {/* EMS */}
                <div className="flex items-start space-x-3 p-4 rounded-lg border hover:bg-accent transition-colors cursor-pointer">
                  <Checkbox
                    id="ems"
                    checked={formData.ems}
                    onCheckedChange={(checked) => handleChange("ems", checked as boolean)}
                    className="mt-1"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                    <div>
                      <Label htmlFor="ems" className="font-medium cursor-pointer block">
                        {t("ems")}
                      </Label>
                      {locale !== "en" && <p className="text-sm text-muted-foreground">Equipment Management System</p>}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground md:justify-end">
                      <span>• {t("emsFeature1")}</span>
                      <span>• {t("emsFeature2")}</span>
                    </div>
                  </div>
                </div>

                {/* SMS */}
                <div className="flex items-start space-x-3 p-4 rounded-lg border hover:bg-accent transition-colors cursor-pointer">
                  <Checkbox
                    id="sms"
                    checked={formData.sms}
                    onCheckedChange={(checked) => handleChange("sms", checked as boolean)}
                    className="mt-1"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                    <div>
                      <Label htmlFor="sms" className="font-medium cursor-pointer block">
                        {t("sms")}
                      </Label>
                      {locale !== "en" && <p className="text-sm text-muted-foreground">Sample Management System</p>}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground md:justify-end">
                      <span>• {t("smsFeature1")}</span>
                      <span>• {t("smsFeature2")}</span>
                    </div>
                  </div>
                </div>

                {/* Test Suite */}
                <div className="flex items-start space-x-3 p-4 rounded-lg border hover:bg-accent transition-colors cursor-pointer">
                  <Checkbox
                    id="testSuite"
                    checked={formData.testSuite}
                    onCheckedChange={(checked) => handleChange("testSuite", checked as boolean)}
                    className="mt-1"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
                    <div>
                      <Label htmlFor="testSuite" className="font-medium cursor-pointer block">
                        {t("testSuite")}
                      </Label>
                      {locale !== "en" && <p className="text-sm text-muted-foreground">Test Suite</p>}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground md:justify-end">
                      <span>• {t("testSuiteFeature1")}</span>
                      <span>• {t("testSuiteFeature2")}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-4 border-t">
              <BilingualLabel
                primary={t("dbArchitecture")}
                secondary={locale !== "en" ? "Database Architecture" : undefined}
                required
              />

              <RadioGroup
                value={formData.dbArchitecture}
                onValueChange={(value) => handleChange("dbArchitecture", value)}
                className="space-y-4"
              >
                {/* Standard Architecture */}
                <div className="relative">
                  <div className="flex items-start space-x-3 rounded-lg border p-4 hover:bg-accent transition-colors cursor-pointer">
                    <RadioGroupItem value="standard" id="standard" className="mt-1" />
                    <Label htmlFor="standard" className="flex-1 cursor-pointer">
                      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr_auto] gap-4 items-start">
                        <div>
                          <div className="font-semibold text-base">{t("standardArchitecture")}</div>
                          <div className="text-sm text-muted-foreground">{t("standardArchitectureSub")}</div>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>• {t("standardFeature1")}</span>
                          <span>• {t("standardFeature2")}</span>
                          <span>• {t("standardFeature3")}</span>
                          <span>• {t("standardFeature4")}</span>
                        </div>
                        <div className="text-sm font-medium text-primary whitespace-nowrap">
                          {t("standardFeatureArrow")}
                        </div>
                      </div>
                    </Label>
                  </div>
                </div>

              </RadioGroup>
            </div>

            <div className="pt-4 space-y-4 border-t">
              <BilingualLabel
                primary={t("pgOwnership")}
                secondary={locale !== "en" ? "PostgreSQL Ownership" : undefined}
                required
              />

              <RadioGroup
                value={formData.pgOwnership}
                onValueChange={(value) => handleChange("pgOwnership", value)}
                className="space-y-4"
              >
                {/* Managed by Provider */}
                <div className="relative">
                  <div className="flex items-start space-x-3 rounded-lg border p-4 hover:bg-accent transition-colors cursor-pointer">
                    <RadioGroupItem value="provider" id="provider" className="mt-1" />
                    <Label htmlFor="provider" className="flex-1 cursor-pointer">
                      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 items-start">
                        <div>
                          <div className="font-semibold text-base">{t("managedByProvider")}</div>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>• {t("providerFeature1")}</span>
                          <span>• {t("providerFeature2")}</span>
                          <span>• {t("providerFeature3")}</span>
                        </div>
                      </div>
                    </Label>
                  </div>
                </div>

                {/* Managed by Client */}
                <div className="relative">
                  <div className="flex items-start space-x-3 rounded-lg border p-4 hover:bg-accent transition-colors cursor-pointer">
                    <RadioGroupItem value="client" id="client" className="mt-1" />
                    <Label htmlFor="client" className="flex-1 cursor-pointer">
                      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 items-start">
                        <div>
                          <div className="font-semibold text-base">{t("managedByClient")}</div>
                          {locale !== "en" && (
                            <div className="text-sm text-muted-foreground">{t("managedByClientSub")}</div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>• {t("clientFeature1")}</span>
                          <span>• {t("clientFeature2")}</span>
                        </div>
                      </div>
                    </Label>
                  </div>
                </div>
              </RadioGroup>

              <div className="pl-4 pt-4 space-y-4 border-l-2">
                <Label className="text-base font-semibold">
                  {t("pgConnectionInfo")} <span className="text-destructive">*</span>
                </Label>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <BilingualLabel
                      primary={t("pgVersion")}
                      secondary={locale !== "en" ? "PostgreSQL Version" : undefined}
                      required
                      htmlFor="pgVersion"
                    />
                    <Select value={formData.pgVersion} onValueChange={(value) => handleChange("pgVersion", value)}>
                      <SelectTrigger id="pgVersion">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="16">PostgreSQL 16</SelectItem>
                        <SelectItem value="17">PostgreSQL 17</SelectItem>
                        <SelectItem value="18">PostgreSQL 18</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {isSelfHosted ? (
                    <div className="space-y-2">
                      <BilingualLabel
                        primary={t("connectionString")}
                        secondary={locale !== "en" ? "Connection String" : undefined}
                        required
                        htmlFor="pgConnectionString"
                      />
                      <div className="relative">
                        <Input
                          id="pgConnectionString"
                          type="text"
                          value={
                            showConnectionString
                              ? formData.pgConnectionString
                              : maskConnectionString(formData.pgConnectionString)
                          }
                          onChange={(e) => handleChange("pgConnectionString", e.target.value)}
                          placeholder={t("connectionStringHint")}
                          required
                          className="pr-10 font-mono text-sm"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                          onClick={() => setShowConnectionString(!showConnectionString)}
                        >
                          {showConnectionString ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded">
                        {t("connectionStringHint")}
                      </p>
                      <p className="text-xs text-muted-foreground">• {t("connectionEncrypted")}</p>
                      <p className="text-xs text-muted-foreground">• {t("slaExcludes")}</p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <BilingualLabel
                            primary={t("providerDbHost")}
                            secondary={locale !== "en" ? "Database Host / IP" : undefined}
                            required
                            htmlFor="providerDbHost"
                          />
                          <Input
                            id="providerDbHost"
                            value={formData.providerDbHost}
                            onChange={(e) => handleChange("providerDbHost", e.target.value)}
                            placeholder={systemAssignedProviderDbHost || "10.14.1.19"}
                            required
                          />
                          <p className="text-xs text-muted-foreground">{t("providerDbHostSelectionHint")}</p>
                          {systemAssignedProviderDbHost ? (
                            <p className="text-xs text-muted-foreground">
                              {t("providerDbHostDefaultHint").replace("{host}", systemAssignedProviderDbHost)}
                            </p>
                          ) : null}
                        </div>

                        <div className="space-y-2">
                          <BilingualLabel
                            primary={t("providerDbPort")}
                            secondary={locale !== "en" ? "Database Port" : undefined}
                            required
                            htmlFor="providerDbPort"
                          />
                          <Input
                            id="providerDbPort"
                            type="number"
                            min={1}
                            max={65535}
                            value={formData.providerDbPort}
                            onChange={(e) => handleChange("providerDbPort", e.target.value)}
                            placeholder={systemAssignedProviderDbPort || "10002"}
                            required
                          />
                          {systemAssignedProviderDbPort ? (
                            <p className="text-xs text-muted-foreground">
                              {t("providerDbPortDefaultHint").replace("{port}", systemAssignedProviderDbPort)}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <BilingualLabel
                          primary={t("providerDatabaseName")}
                          secondary={locale !== "en" ? "Database Name" : undefined}
                          required
                          htmlFor="providerDatabaseName"
                        />
                        <Input
                          id="providerDatabaseName"
                          value={formData.providerDatabaseName}
                          readOnly
                          placeholder={t("providerDatabaseNameAuto")}
                          className="bg-muted/40"
                        />
                        <p className="text-xs text-muted-foreground">{t("providerDatabaseNameHint")}</p>
                        <p className="text-xs text-muted-foreground">{t("providerValidationHint")}</p>
                      </div>
                    </>
                  )}

                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTestConnection}
                        disabled={
                          connectionTestStatus === "testing" ||
                          (isSelfHosted
                            ? !formData.pgConnectionString.trim()
                            : !sanitizeHostInput(formData.providerDbHost || systemAssignedProviderDbHost) ||
                              !formData.providerDbPort.trim())
                        }
                      className="w-full bg-transparent"
                    >
                      {connectionTestStatus === "testing" ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {isSelfHosted ? t("testingConnection") : t("providerValidationTesting")}
                        </>
                      ) : connectionTestStatus === "success" ? (
                        <>
                          <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
                          {isSelfHosted ? t("connectionVerified") : t("providerValidationVerified")}
                        </>
                      ) : connectionTestStatus === "error" ? (
                        <>
                          <XCircle className="mr-2 h-4 w-4 text-red-600" />
                          {isSelfHosted ? t("connectionFailed") : t("providerValidationFailed")}
                        </>
                      ) : (
                        isSelfHosted ? t("testConnection") : t("validateProviderDatabase")
                      )}
                    </Button>
                    {connectionTestMessage && (
                      <p
                        className={`text-xs ${
                          connectionTestStatus === "success"
                            ? "text-green-600"
                            : connectionTestStatus === "error"
                              ? "text-red-600"
                              : "text-muted-foreground"
                        }`}
                      >
                        {connectionTestMessage}
                      </p>
                    )}
                  </div>

                  {!isSelfHosted && connectionValidationChecks && (
                    <div className="rounded-md border bg-muted/40 p-3 text-sm">
                      <p className="font-medium">{t("providerValidationChecklist")}</p>
                      <div className="mt-2 space-y-1 text-muted-foreground">
                        <p>{connectionValidationChecks.hostAccessible ? "✓" : "•"} {t("providerCheckHost")}</p>
                        <p>{connectionValidationChecks.portAvailable ? "✓" : "•"} {t("providerCheckPort")}</p>
                        <p>{connectionValidationChecks.databaseNameAvailable ? "✓" : "•"} {t("providerCheckDatabase")}</p>
                      </div>
                    </div>
                  )}

                  {isSelfHosted && connectionTestStatus !== "success" && (
                    <p className="text-xs text-muted-foreground">{t("testConnectionFirst")}</p>
                  )}
                  {!isSelfHosted && connectionTestStatus !== "success" && (
                    <p className="text-xs text-muted-foreground">{t("providerValidateFirst")}</p>
                  )}
                </div>
              </div>
            </div>

            <Alert variant="default" className="bg-blue-50 border-blue-200">
              <AlertTriangle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-sm space-y-3">
                <p className="font-semibold text-blue-900">⚠ {t("importantNotice")}</p>

                <ul className="list-disc pl-5 space-y-1 text-blue-800">
                  <li>{t("notice1")}</li>
                  <li>{t("notice2")}</li>
                  <li>{t("notice3")}</li>
                </ul>
              </AlertDescription>
            </Alert>

            {submitError && (
              <Alert variant="default" className="border-red-200 bg-red-50">
                <AlertDescription className="text-red-700">{submitError}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={handleBack} className="flex-1 bg-transparent" size="lg">
                {t("previous")}
              </Button>
              <Button type="submit" className="flex-1" size="lg" disabled={isSubmitDisabled() || isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isApprovalRequestEditMode ? t("savingChanges") : "Submitting..."}
                  </>
                ) : (
                  isApprovalRequestEditMode ? t("saveChanges") : t("submit")
                )}
              </Button>
            </div>
            {isSubmitDisabled() && (
              <p className="text-sm text-muted-foreground">{getSubmitBlockReason()}</p>
            )}
          </form>
        )}

        {step === 3 && (
          <div className="space-y-6">
            {/* Logo */}
            <div className="flex justify-start">
              <img
                src="https://www.theonelab.co/wp-content/uploads/2024/08/logo0806.jpg"
                alt="The One Group"
                className="h-12 object-contain"
              />
            </div>

            {/* Success Header */}
            <div className="bg-[#1e3a5f] rounded-lg p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0d9488]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{successTitle}</h2>
                  {successSecondaryLabel && <p className="text-sm text-white/80">{successSecondaryLabel}</p>}
                </div>
              </div>
              <p className="text-white/90">{successMessage}</p>
              {registrationId && <p className="mt-2 text-sm text-white/80">Registration ID: {registrationId}</p>}
              {locale !== "en" && (
                <p className="text-sm text-white/70 mt-1">{successSecondaryMessage}</p>
              )}
            </div>

            {/* Current Status */}
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-[#0d9488] px-4 py-2">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  {t("currentStatus")}
                  {locale !== "en" && <span className="text-white/80 text-sm font-normal">/ Current Status</span>}
                </h3>
              </div>
              <div className="p-4 bg-background space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    {t("status")}
                    {locale !== "en" && <span className="text-xs ml-1">/ Status</span>}
                  </span>
                  <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full font-medium text-sm ${statusBadgeConfig.className}`}>
                    <span className={`h-2 w-2 rounded-full ${submissionStatus === "rejected" ? "bg-red-500" : submissionStatus === "approved" ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
                    {statusBadgeConfig.text}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    {t("submittedOn")}
                    {locale !== "en" && <span className="text-xs ml-1">/ Submitted on</span>}
                  </span>
                  <span className="font-medium">{submittedDate}</span>
                </div>
              </div>
            </div>

            {/* What happens next */}
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-[#1e3a5f] px-4 py-2">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <FileCheck className="h-4 w-4" />
                  {t("whatHappensNext")}
                  {locale !== "en" && <span className="text-white/80 text-sm font-normal">/ What happens next?</span>}
                </h3>
              </div>
              <div className="p-4 bg-background">
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d9488] text-white text-xs font-medium shrink-0">
                      1
                    </span>
                    <div>
                      <p>{t("nextStep1")}</p>
                      {locale !== "en" && (
                        <p className="text-sm text-muted-foreground">Our team will review your registration</p>
                      )}
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d9488] text-white text-xs font-medium shrink-0">
                      2
                    </span>
                    <div>
                      <p>{t("nextStep2")}</p>
                      {locale !== "en" && (
                        <p className="text-sm text-muted-foreground">
                          We may contact you if additional information is required
                        </p>
                      )}
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d9488] text-white text-xs font-medium shrink-0">
                      3
                    </span>
                    <div>
                      <p>{t("nextStep3")}</p>
                      {locale !== "en" && (
                        <p className="text-sm text-muted-foreground">You will receive an email once approved</p>
                      )}
                    </div>
                  </li>
                </ul>
              </div>
            </div>

            {/* No action required */}
            <div className="border border-[#dc2626] rounded-lg p-4 bg-red-50">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dc2626] text-white shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-[#dc2626]">
                    {submissionOutcome === "updated" ? t("reviewContinues") : t("noActionRequired")}
                  </p>
                  {locale !== "en" && (
                    <p className="text-sm text-[#dc2626]/80">
                      {submissionOutcome === "updated"
                        ? "Central admin review will continue with the updated information."
                        : "No further action is required at this time."}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Back to dashboard button */}
            <Button
              variant="outline"
              className="w-full bg-[#1e3a5f] text-white hover:bg-[#1e3a5f]/90 hover:text-white border-[#1e3a5f]"
              size="lg"
              onClick={handleBackToAdminPage}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Admin Page
              {locale !== "en" && <span className="ml-2 text-white/80">/ 返回管理頁</span>}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
